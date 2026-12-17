import type { IAutoMovieMotionError } from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { buildHumanArmClearanceArcSeeds } from "../clearance/buildHumanArmClearanceArcSeeds";
import { prepareSeed } from "../clearance/human-arm-seed/prepareSeed";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import { windowHumanArmTrajectoryContext } from "../kinematics/windowHumanArmTrajectoryContext";
import { prepareOptimise } from "../timing/human-arm-optimiser/prepareOptimise";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";
import { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";
import { readHumanArmTrajectoryChanges } from "./readHumanArmTrajectoryChanges";

/**
 * Repair placement failures on the laid trajectory's own stations. The ends of
 * each repair keep their original coordinates and their neighbours beyond
 * them. Check all joins on the original grid. A clear path can still need
 * retiming outside the repaired window, so return its full pace reading.
 *
 * Parameter fine: The action's geometry on the trajectory's frame grid.
 * Parameter trajectory: The laid trajectory the model refused, with its
 *   reading.
 * Parameter pace: Include speeding intervals when the layout is free to change.
 * Returns: The repaired path when all placement constraints hold; else the
 *   solver's termination and the reader of the nearest refused trial, apart
 *   from the refused path itself.
 */
export function repairHumanArmTrajectory(
  fine: IHumanArmTrajectoryModelContext,
  trajectory: IRepairSource,
  pace: boolean = false,
): IRepairOutcome {
  const initialEvaluation: IEvaluation | undefined = trajectory.read.evaluation;
  if (initialEvaluation === undefined || fine.still || fine.n < 3) return {};
  let quadratic: IAutoMovieMotionError.IQuadraticTermination | undefined;
  // Each refused trial on the whole path, read only where the repair refuses
  // and its caller asks for the nearest (`IRepairOutcome.nearest`).
  const trials: ITrial[] = [];
  const nearest = (): IHumanArmTrajectoryReading | undefined => {
    let found: IHumanArmTrajectoryReading | undefined;
    for (const trial of trials) {
      const evaluation: IEvaluation = trial.read();
      if (
        evaluation.placement.value <
        (found?.evaluation ?? initialEvaluation).placement.value
      )
        found = { x: trial.x, evaluation };
    }
    return found;
  };
  const refused = (): IRepairOutcome => ({
    ...(quadratic === undefined ? {} : { quadratic }),
    ...(trials.length === 0 ? {} : { nearest }),
  });

  const clearanceViolation = (ev: IEvaluation): number => {
    let worst: number = 0;
    for (let a: number = 0; a < ev.swept.length; ++a) {
      const armSwept = ev.swept[a];
      if (armSwept !== undefined) {
        for (const sweeps of armSwept) {
          if (sweeps === undefined) continue;
          for (const sweep of sweeps) {
            const v: number = (sweep.lower - sweep.clear) * 1000;
            if (v > worst) worst = v;
          }
        }
      }
      const armPairs = ev.pairs[a];
      if (armPairs !== undefined) {
        for (const pairAt of armPairs) {
          if (pairAt === undefined) continue;
          for (const pair of pairAt.deepest) {
            if (!pair.rested && pair.short > worst) worst = pair.short;
          }
          // A moving thigh can enter a hand between its surface probes.
          // Rank the reverse witnesses on the same millimetre scale.
          for (const pair of pairAt.embedded) {
            if (!pair.rested && pair.short > worst) worst = pair.short;
          }
        }
      }
    }
    return worst;
  };
  type IWindow = { from: number; to: number };
  let omplTried: boolean = false;
  // Only the initial path gets a compact repair pass. The fallback may
  // revisit it when no arc improved the path. Keep the attempted widths
  // within this solve so the same endpoints and seed are never solved twice.
  const attempted: Set<2 | 4 | "span"> = new Set();
  let fullAttempted: boolean = false;
  const runLocalWindows = (
    startX: readonly (readonly number[])[][],
    startEval: IEvaluation,
    modes: readonly (2 | 4 | "span")[],
    maxWindowStations: number,
  ): IRepairOutcome | undefined => {
    // A hand can sink below its contact surface without a collider pair
    // failing. Include its signed distance row in the local solve. Only
    // physical obstructions justify searching for a different route.
    const failed: readonly boolean[] = pace
      ? startEval.failing
      : startEval.placementFailing;
    for (const mode of modes) {
      if (
        startEval === initialEvaluation &&
        (fullAttempted ||
        attempted.has(mode))
      )
        continue;
      const windows: IWindow[] = [];
      if (mode === "span") {
        windows.push({ from: 0, to: fine.n - 1 });
      } else {
        for (let k: number = 0; k < fine.n; ++k) {
          if (!failed[k]) continue;
          const from: number = Math.max(0, k - mode);
          const to: number = Math.min(fine.n - 1, k + mode);
          const previous: IWindow | undefined = windows.at(-1);
          if (previous === undefined || previous.to < from)
            windows.push({ from, to });
          else previous.to = to;
        }
      }
      if (windows.length === 0) return refused();
      if (
        windows.some(
          ({ from, to }: IWindow): boolean => to - from + 1 > maxWindowStations,
        )
      )
        continue;

      const full: boolean =
        windows.length === 1 &&
        windows[0]!.from === 0 &&
        windows[0]!.to === fine.n - 1;
      if (startEval === initialEvaluation) {
        attempted.add(mode);
        fullAttempted = full;
      }
      const x: number[][][] = startX.map(
        (arm: readonly (readonly number[])[]): number[][] =>
          arm.map((q: readonly number[]): number[] => [...q]),
      );
      const changed: boolean[] = new Array<boolean>(fine.n).fill(false);
      let complete: boolean = true;
      for (const { from, to } of windows) {
        const selected: number[] = Array.from(
          { length: to - from + 1 },
          (_, i: number): number => from + i,
        );
        const open: boolean = to === fine.n - 1 && fine.open;
        const window: IHumanArmTrajectoryModelContext | undefined =
          windowHumanArmTrajectoryContext(fine, selected, false, !open);
        if (window === undefined) {
          complete = false;
          break;
        }
        const local: IHumanArmTrajectoryModelContext = {
          ...window,
          rest: x.map((arm: number[][]): number[] => arm[from]!),
          back: x.map((arm: number[][]): number[] => arm[to]!),
          beyond: {
            before:
              from === 0
                ? fine.beyond?.before
                : x.map((arm: number[][]): number[] => arm[from - 1]!),
            after:
              to === fine.n - 1
                ? fine.beyond?.after
                : x.map((arm: number[][]): number[] => arm[to + 1]!),
          },
        };
        const seed: number[][][] = x.map((arm: number[][]): number[][] =>
          arm.slice(from, to + 1),
        );
        const optimise: ReturnType<typeof prepareOptimise> =
          prepareOptimise(local);
        let answer: ReturnType<typeof optimise> = optimise(seed);
        const originalQuadratic = answer.quadratic;
        const free: boolean =
          !open &&
          local.sites.every((sites): boolean =>
            sites.every(
              (site, k: number): boolean =>
                k === 0 || k === local.n - 1 || site === undefined,
            ),
          );
        // An obstacle can separate the endpoints' clear configurations into
        // different local basins. Try the existing OMPL seed only once on a
        // compact free transport. A hold carries task constraints the sampler
        // cannot change.
        if (
          answer.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE &&
          free &&
          !omplTried &&
          local.n <= 20 &&
          (mode !== 2 || (from === 0 && to === fine.n - 1)) &&
          selected.some((k: number): boolean => startEval.obstructed[k]!)
        ) {
          omplTried = true;
          const pinned: (number[][] | undefined)[] = new Array(local.n);
          pinned[local.n - 1] = local.back;
          const tried: ReturnType<typeof optimise> = optimise(
            prepareSeed(local, local)(pinned),
          );
          if (tried.evaluation.worst.value < answer.evaluation.worst.value)
            answer = tried;
        }
        for (let k: number = from + 1; k < (open ? to + 1 : to); ++k) {
          changed[k] = true;
          for (let a: number = 0; a < x.length; ++a)
            x[a]![k] = answer.x[a]![k - from]!;
        }
        if (answer.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE) {
          quadratic ??= originalQuadratic ?? answer.quadratic;
          // The window's last iterate on the whole path is a refused trial.
          trials.push({
            x,
            read: (): IEvaluation =>
              trajectory.read.evaluate(x, { reading: startEval, laid: changed }),
          });
          complete = false;
          break;
        }
      }
      // Widening a window that already covers the whole action would
      // repeat the same solve with the same end conditions and seed.
      if (!complete) {
        if (full) break;
        continue;
      }
      const checked: IEvaluation = trajectory.read.evaluate(x, {
        reading: startEval,
        laid: changed,
      });
      if (
        (pace ? checked.worst : checked.placement).value <=
        HUMAN_ARM_TRAJECTORY_TOLERANCE
      )
        return { reading: { x, evaluation: checked } };
      trials.push({ x, read: (): IEvaluation => checked });
      if (full) break;
    }
    return undefined;
  };

  // Pass 1 (local-only SQP on shallow, narrow obstructions):
  // When the initial defect is shallow (<= 35 mm) and confined to compact
  // windows (<= 20 stations), repair only those local stations first so
  // unaffected intervals keep their exact authored geometry and pace.
  const initialClearance: number = clearanceViolation(initialEvaluation);
  if (!pace && initialClearance <= 35) {
    const localSolved: IRepairOutcome | undefined = runLocalWindows(
      trajectory.read.x,
      initialEvaluation,
      [2, 4],
      20,
    );
    if (localSolved !== undefined) return localSolved;
  }

  // Pass 2 (closed-form analytic homotopy escape per obstructed pin-to-pin
  // span when local SQP cannot clear or obstruction is deep/wide):
  // Evaluate each obstructed free sub-interval [p0, p1] independently so
  // approach and withdrawal each select their own cleanest lateral, back, or
  // overhead clearance-arc seed (TrajOpt InitInfo::GIVEN_TRAJ / MoveIt2).
  const MAX_ARC_EVAL_WINDOW: number = 128;
  const MAX_ARC_POLISH_WINDOW: number = 48;
  let baseX: readonly (readonly number[])[][] = trajectory.read.x;
  let evaluation: IEvaluation = initialEvaluation;
  if (!pace && initialClearance > HUMAN_ARM_TRAJECTORY_TOLERANCE) {
    const pins: number[] = [0];
    for (let k: number = 1; k < fine.n - 1; ++k)
      if (fine.sites.some((sites) => sites[k] !== undefined)) pins.push(k);
    pins.push(fine.n - 1);
    const spanWindows: { from: number; to: number }[] = [];
    for (let p: number = 0; p + 1 < pins.length; ++p) {
      const p0: number = pins[p]!;
      const p1: number = pins[p + 1]!;
      if (p1 - p0 <= 1 || p1 - p0 + 1 > MAX_ARC_EVAL_WINDOW) continue;
      let obstructed: boolean = false;
      for (let k: number = p0; k <= p1; ++k) {
        if (initialEvaluation.obstructed[k]) {
          obstructed = true;
          break;
        }
      }
      if (obstructed) spanWindows.push({ from: p0, to: p1 });
    }
    if (spanWindows.length > 0) {
      const candidateX: number[][][] = trajectory.read.x.map(
        (arm: number[][]): number[][] =>
          arm.map((q: number[]): number[] => [...q]),
      );
      const changed: boolean[] = new Array<boolean>(fine.n).fill(false);
      let anyImproved: boolean = false;
      let allSpansCleared: boolean = true;
      let clearedApproach:
        | { readonly times: readonly number[]; readonly x: readonly (readonly number[])[][] }
        | undefined;
      for (const { from, to } of spanWindows) {
        const selected: number[] = Array.from(
          { length: to - from + 1 },
          (_, i: number): number => from + i,
        );
        const open: boolean = to === fine.n - 1 && fine.open;
        const window: IHumanArmTrajectoryModelContext | undefined =
          windowHumanArmTrajectoryContext(fine, selected, false, !open);
        if (window === undefined) {
          allSpansCleared = false;
          continue;
        }
        const local: IHumanArmTrajectoryModelContext = {
          ...window,
          rest: candidateX.map((arm: number[][]): number[] => arm[from]!),
          back: candidateX.map((arm: number[][]): number[] => arm[to]!),
          beyond: {
            before:
              from === 0
                ? fine.beyond?.before
                : candidateX.map((arm: number[][]): number[] => arm[from - 1]!),
            after:
              to === fine.n - 1
                ? fine.beyond?.after
                : candidateX.map((arm: number[][]): number[] => arm[to + 1]!),
          },
        };
        const seed: number[][][] = candidateX.map(
          (arm: number[][]): number[][] => arm.slice(from, to + 1),
        );
        const evalLocal = prepareHumanArmTrajectoryEvaluate(local);
        const seedEval: IEvaluation = evalLocal(seed);
        const baseSpanClearance: number = clearanceViolation(seedEval);
        if (baseSpanClearance <= HUMAN_ARM_TRAJECTORY_TOLERANCE) continue;
        let reversed: number[][][] | undefined;
        // When a returning span withdraws to the starting posture after a
        // cleared approach, include the time-reversed approach trajectory as a
        // homotopy-preserving return candidate (MoveIt2 / OMPL symmetric return).
        if (
          clearedApproach !== undefined &&
          to === fine.n - 1 &&
          !open &&
          local.n >= 3
        ) {
          const appTimes: readonly number[] = clearedApproach.times;
          const appT0: number = appTimes[0]!;
          const appSpan: number = Math.max(
            1e-9,
            appTimes[appTimes.length - 1]! - appT0,
          );
          const locT0: number = local.times[0]!;
          const locSpan: number = Math.max(
            1e-9,
            local.times[local.n - 1]! - locT0,
          );
          reversed = seed.map(
            (arm: number[][], a: number): number[][] => {
              const appArm: readonly (readonly number[])[] =
                clearedApproach!.x[a]!;
              const endDelta: number[] = arm[0]!.map(
                (v: number, j: number): number =>
                  v - appArm[appArm.length - 1]![j]!,
              );
              return arm.map((q: number[], k: number): number[] => {
                if (k === 0 || k === local.n - 1) return [...q];
                const u: number = (local.times[k]! - locT0) / locSpan;
                const tApp: number = appT0 + (1 - u) * appSpan;
                let hi: number = 1;
                while (hi < appTimes.length - 1 && appTimes[hi]! < tApp) ++hi;
                const lo: number = hi - 1;
                const dt: number = Math.max(1e-9, appTimes[hi]! - appTimes[lo]!);
                const f: number = Math.max(
                  0,
                  Math.min(1, (tApp - appTimes[lo]!) / dt),
                );
                const qLo: readonly number[] = appArm[lo]!;
                const qHi: readonly number[] = appArm[hi]!;
                const blend: number = 1 - u;
                return qLo.map(
                  (v: number, j: number): number =>
                    v + (qHi[j]! - v) * f + blend * endDelta[j]!,
                );
              });
            },
          );
        }
        function* candidates(): Generator<number[][][], void> {
          if (reversed !== undefined) yield reversed;
          yield* buildHumanArmClearanceArcSeeds(local, seed, seedEval);
        }
        const ranked: { arc: number[][][]; evaluation: IEvaluation; clearance: number }[] = [];
        let chosen: number[][][] | undefined;
        for (const arc of candidates()) {
          // A detour changes the interior of one or more spans. The seed
          // already owns both endpoint placements and any untouched joins.
          const laid: boolean[] | undefined = readHumanArmTrajectoryChanges(
            seed,
            arc,
          );
          const ev: IEvaluation = laid === undefined
            ? evalLocal(arc)
            : laid.some(Boolean)
              ? evalLocal(arc, { reading: seedEval, laid })
              : seedEval;
          if (ev.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE) {
            chosen = arc;
            break;
          }
          ranked.push({
            arc,
            evaluation: ev,
            clearance: clearanceViolation(ev),
          });
        }
        if (chosen === undefined && ranked.length === 0) {
          allSpansCleared = false;
          continue;
        }
        if (chosen === undefined) {
          ranked.sort((a, b) => {
            const aClear: number = a.clearance <= HUMAN_ARM_TRAJECTORY_TOLERANCE
              ? 0
              : a.clearance;
            const bClear: number = b.clearance <= HUMAN_ARM_TRAJECTORY_TOLERANCE
              ? 0
              : b.clearance;
            if (Math.abs(aClear - bClear) > 1e-6) return aClear - bClear;
            return a.evaluation.worst.value - b.evaluation.worst.value;
          });
          const first = ranked[0];
          // On long spans (> 48 stations), accept an analytic arc whose
          // placement is already clear (retime handles pace) or whose
          // clearance dropped sharply so local [2, 4] SQP can finish it
          // without running expensive whole-span SQP.
          if (local.n > MAX_ARC_POLISH_WINDOW) {
            if (
              first !== undefined &&
              (first.evaluation.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE ||
                first.clearance < baseSpanClearance - 10)
            ) {
              chosen = first.arc;
            }
          } else {
            const primarySeed: number[][][] | undefined =
              first !== undefined &&
              (first.clearance <= HUMAN_ARM_TRAJECTORY_TOLERANCE ||
                first.clearance < baseSpanClearance - HUMAN_ARM_TRAJECTORY_TOLERANCE)
                ? first.arc
                : local.n <= 40 && baseSpanClearance <= 60
                  ? seed
                  : undefined;
            if (primarySeed !== undefined) {
              const optimiseSpan = prepareOptimise(
                local,
                undefined,
                undefined,
                false,
                evalLocal,
              );
              const tried = optimiseSpan(
                primarySeed,
                undefined,
                undefined,
                primarySeed === seed ? seedEval : first!.evaluation,
              );
              if (
                tried.evaluation.worst.value <=
                HUMAN_ARM_TRAJECTORY_TOLERANCE
              ) {
                chosen = tried.x;
              } else {
                quadratic ??= tried.quadratic;
                const fallback =
                  primarySeed === seed ? first : ranked[1];
                if (
                  fallback !== undefined &&
                  (fallback.clearance <= HUMAN_ARM_TRAJECTORY_TOLERANCE ||
                    fallback.clearance < baseSpanClearance + 5)
                ) {
                  const tried2 = optimiseSpan(
                    fallback.arc,
                    undefined,
                    undefined,
                    fallback.evaluation,
                  );
                  if (
                    tried2.evaluation.worst.value <=
                    HUMAN_ARM_TRAJECTORY_TOLERANCE
                  ) {
                    chosen = tried2.x;
                  } else if (
                    tried.evaluation.placement.value <=
                      HUMAN_ARM_TRAJECTORY_TOLERANCE
                  ) {
                    chosen = tried.x;
                  } else if (
                    tried2.evaluation.placement.value <=
                      HUMAN_ARM_TRAJECTORY_TOLERANCE
                  ) {
                    chosen = tried2.x;
                  }
                } else if (
                  tried.evaluation.placement.value <=
                    HUMAN_ARM_TRAJECTORY_TOLERANCE
                ) {
                  chosen = tried.x;
                }
              }
            }
          }
        }
        if (chosen !== undefined) {
          anyImproved = true;
          if (from === 0) clearedApproach = { times: local.times, x: chosen };
          for (let k: number = from + 1; k < (open ? to + 1 : to); ++k) {
            changed[k] = true;
            for (let a: number = 0; a < candidateX.length; ++a)
              candidateX[a]![k] = chosen[a]![k - from]!;
          }
        } else {
          allSpansCleared = false;
        }
      }
      if (anyImproved) {
        const checked: IEvaluation = trajectory.read.evaluate(candidateX, {
          reading: initialEvaluation,
          laid: changed,
        });
        if (checked.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
          return { reading: { x: candidateX, evaluation: checked } };
        trials.push({ x: candidateX, read: (): IEvaluation => checked });
        if (
          allSpansCleared ||
          checked.placement.value < initialEvaluation.placement.value
        ) {
          baseX = candidateX;
          evaluation = checked;
        }
      }
    }
  }

  const modes: readonly (2 | 4 | "span")[] =
    fine.n <= 24 ? [2, 4, "span"] : [2, 4];
  const fallback: IRepairOutcome | undefined = runLocalWindows(
    baseX,
    evaluation,
    modes,
    Infinity,
  );
  if (fallback !== undefined) return fallback;
  return refused();
}

/** The original coordinates and the reader that verifies both joins. */
interface IRepairSource {
  readonly read: Pick<IAdmittedHumanArmTrajectory["read"], "x" | "evaluate" | "evaluation">;
}

/** A geometrically feasible path or the solver finding if a trial stopped. */
interface IRepairOutcome {
  readonly reading?: IHumanArmTrajectoryReading;
  readonly quadratic?: IAutoMovieMotionError.IQuadraticTermination;

  /**
   * The reader of the refused trial nearest admission by its placement on
   * the whole path; none where no trial came nearer than the path handed to
   * the repair. Present only on a refusal with a trial.
   */
  readonly nearest?: () => IHumanArmTrajectoryReading | undefined;
}

/** A refused trial: its whole path and the reader of its evaluation. */
interface ITrial {
  /** Each arm's coordinates at each grid instant. */
  readonly x: number[][][];

  /** The evaluation of the whole path, read where a caller asks. */
  readonly read: () => IEvaluation;
}
