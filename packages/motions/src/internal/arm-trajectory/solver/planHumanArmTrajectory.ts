import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanArmTrajectory,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_SKIN";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import {
  prepareBoundedHumanArmKnotRates,
} from "../timing/prepareBoundedHumanArmKnotRates";
import type {
  IHumanArmTrajectoryKnotRates,
} from "../timing/IHumanArmTrajectoryKnotRates";
import type {
  IAdmittedHumanArmTrajectory,
} from "./IAdmittedHumanArmTrajectory";
import { HumanArmTrajectoryPaced } from "../timing/HumanArmTrajectoryPaced";
import type {
  IHumanArmTrajectoryTransports,
} from "../timing/IHumanArmTrajectoryTransports";
import {
  prepareHumanArmTrajectoryTransports,
} from "../timing/prepareHumanArmTrajectoryTransports";
import {
  prepareSnapHumanArmTrajectory,
} from "../timing/prepareSnapHumanArmTrajectory";
import type {
  IReadHumanArmTrajectoryStretch,
} from "../timing/IReadHumanArmTrajectoryStretch";
import type {
  IHumanArmTrajectoryStretchContext,
} from "../timing/IHumanArmTrajectoryStretchContext";
import type {
  IHumanArmTrajectoryStretchGrid,
} from "../timing/IHumanArmTrajectoryStretchGrid";
import type {
  IHumanArmTrajectoryStretchKnots,
} from "../timing/IHumanArmTrajectoryStretchKnots";
import {
  prepareKnottedHumanArmTrajectoryContext,
} from "../timing/prepareKnottedHumanArmTrajectoryContext";
import type {
  IHumanArmTrajectoryStretchSolution,
} from "../timing/IHumanArmTrajectoryStretchSolution";
import {
  placeHumanArmTrajectoryKnots,
} from "../timing/placeHumanArmTrajectoryKnots";
import {
  isHumanArmTrajectoryStretchAdmitted,
} from "../timing/isHumanArmTrajectoryStretchAdmitted";
import {
  readHumanArmTrajectoryStretchPlayback,
} from "../timing/readHumanArmTrajectoryStretchPlayback";
import {
  optimiseHumanArmTrajectoryStretch,
} from "../timing/optimiseHumanArmTrajectoryStretch";
import {
  readHumanArmTrajectoryStretchRefusal,
} from "../timing/readHumanArmTrajectoryStretchRefusal";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";
import type { IHumanArmLaidTrajectoryRead } from "./IHumanArmLaidTrajectoryRead";
import { prepareKeyedHumanArmTransports } from "./prepareKeyedHumanArmTransports";
import { closeHumanArmPaceDuration } from "../timing/closeHumanArmPaceDuration";
import { isHumanArmMirrorLeftFirst } from "./isHumanArmMirrorLeftFirst";
import { mirrorHumanArmTrajectory } from "../mirrorHumanArmTrajectory";
import { prepareHumanArmHermite } from "../kinematics/prepareHumanArmHermite";
import {
  prepareHumanArmTrajectoryContactCircle,
} from "../prepareHumanArmTrajectoryContactCircle";
import { prepareHumanArmTrajectoryContext } from "../prepareHumanArmTrajectoryContext";
import { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";
import { prepareHumanArmTrajectoryPlayback } from "../timing/prepareHumanArmTrajectoryPlayback";
import { prepareNameArmTrajectoryPair } from "./prepareNameArmTrajectoryPair";
import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import { prepareReadHumanArmTrajectoryAdmission } from "./prepareReadHumanArmTrajectoryAdmission";
import { prepareTraceHumanArmWaypoints } from "./prepareTraceHumanArmWaypoints";
import { readHumanArmFrameGrid } from "../readHumanArmFrameGrid";
import { windowHumanArmTrajectoryContext } from "../kinematics/windowHumanArmTrajectoryContext";
import type { IProblem as IHumanArmTrajectoryProblem } from "../human-arm-trajectory/IProblem";
import type { IMirrorTold as IHumanArmTrajectoryMirrorTold } from "../human-arm-trajectory/IMirrorTold";
import type { ISolved as IHumanArmTrajectorySolved } from "../human-arm-trajectory/ISolved";
import type { IArm as IHumanArmTrajectoryArm } from "../human-arm-trajectory/IArm";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import { prepareRanged as humanArmTrajectoryModelPrepareRanged } from "../human-arm-trajectory-model/prepareRanged";
import type { IHolds as IHumanArmSeedHolds } from "../clearance/human-arm-seed/IHolds";
import { prepareHolds as humanArmSeedPrepareHolds } from "../clearance/human-arm-seed/prepareHolds";
import { prepareSeed as humanArmSeedPrepareSeed } from "../clearance/human-arm-seed/prepareSeed";
import { prepareOptimise } from "../timing/human-arm-optimiser/prepareOptimise";
import { prepareDeepest as humanArmTrajectoryPairsPrepareDeepest } from "../human-arm-trajectory-pairs/prepareDeepest";
import { prepareEmbedded } from "../human-arm-trajectory-overlap/prepareEmbedded";
import { prepareCrossing } from "../human-arm-trajectory-overlap/prepareCrossing";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";

/**
 * The work of `HumanArmTrajectory.solve`: one solve per span. A refused
 * trajectory's hold whose hand pose its law prescribes is first tracked frame by
 * frame on the swivel, the arm's one freedom there (Tolani, Goswami and Badler
 * 2000, section 3.2). An earlier solution admitted as it stands is the plan.
 * Otherwise solve the hold poses before optimising the trajectory between them.
 * It records in `told` whether it reads the mirror image, so `solve` can tell a
 * refusal in the author's names.
 * Parameter read: The problem on given waypoints' seconds.
 * Parameter times: The first knots' seconds, ascending, on the frame grid.
 * Parameter trajectory: A laid trajectory the model refused, when one was read.
 * Parameter warm: An earlier solution of this action on this span's seconds.
 * Parameter stretches: Whether the span is its law's own, lengthened by a replan.
 * Parameter told: Set when the problem is solved in its mirror image.
 * Returns: Each arm's trajectory, in the problem's order, and the solution.
 * When no trajectory meets the constraints at its knots
 * and on the frame grid.
 */
export function planHumanArmTrajectory(
  read: (times: readonly number[]) => IHumanArmTrajectoryProblem,
  times: readonly number[],
  trajectory: IAdmittedHumanArmTrajectory | undefined,
  warm: IAutoMovieMotionHumanArmTrajectory.IState | undefined,
  stretches: boolean,
  told: IHumanArmTrajectoryMirrorTold,
): IHumanArmTrajectorySolved {
  // The frame grid over the span, the instants the played trajectory is
  // admitted at: the trajectory's own where one was read. The knots are
  // instants of that grid, the nearest to the caller's, so a stretch
  // refined to the end is bounded at exactly the instants it is read at.
  const grid: readonly number[] =
    trajectory?.read.context.times ??
    readHumanArmFrameGrid(times[0]!, times[times.length - 1]!);
  const snap = prepareSnapHumanArmTrajectory(grid);
  const snapped: number[] = snap(times);
  const first: IHumanArmTrajectoryProblem = read(
    snapped.map((g: number): number => grid[g]!),
  );
  const flip: boolean = isHumanArmMirrorLeftFirst(first);
  told.flip = flip;
  const reading: IReadHumanArmTrajectoryStretch = flip
    ? (t: readonly number[]): IHumanArmTrajectoryProblem =>
        mirrorHumanArmTrajectory(read(t))
    : read;
  const problem: IHumanArmTrajectoryProblem = flip
    ? mirrorHumanArmTrajectory(first)
    : first;
  const contextOf: IHumanArmTrajectoryStretchContext =
    trajectory?.read.of ??
    prepareHumanArmTrajectoryContext(
      problem.body,
      problem.arms.map(
        (arm: IHumanArmTrajectoryArm): AutoMovieHumanSide => arm.side,
      ),
    );
  const fine: IHumanArmTrajectoryModelContext = trajectory?.read.context ?? contextOf(reading(grid));
  const whole: IHumanArmTrajectoryStretchGrid = {
    reading,
    contextOf,
    grid,
    fine,
  };
  const initial: IHumanArmTrajectoryStretchKnots = {
    knots: snapped,
    problem,
    context: prepareKnottedHumanArmTrajectoryContext(whole, snapped, problem),
  };
  // The span's first instant is fixed: the arm the trajectory leaves from, as
  // the action is entered, which no solve moves. A rest inside a body is
  // refused at once, naming the instant: no path leaves it clear.
  const inside: AutoMovieMotionHumanRefusal | undefined = restInside(
    fine,
    problem,
  );
  if (inside !== undefined) throw inside;
  let evaluate:
    | ReturnType<typeof prepareHumanArmTrajectoryEvaluate>
    | undefined = trajectory?.read.evaluate;
  const bounded = prepareBoundedHumanArmKnotRates(fine);

  // A laid trajectory whose worst term is its speed has the transports its
  // reading fails retimed along their own paths (TOPP-RA,
  // `prepareHumanArmTrajectoryTransports`): each transport's least duration
  // within every joint's velocity limit and the law's own pace, its time map
  // slowed to its span where the span holds it, the holds kept at their
  // instants (a held site moves with the clock), and the trajectory read again in
  // full, which admits it or hands it on. Where a transport's least exceeds
  // its span and the law's own tempo sets the span (`stretches`), the caller
  // is handed the whole span stretched by that transport's ratio at once; a
  // span an end of which a meeting fixes goes to the optimiser.
  if (
    trajectory !== undefined &&
    warm === undefined &&
    trajectory.refused === "speed" &&
    trajectory.read.evaluation !== undefined
  ) {
    const span: number = fine.times[fine.n - 1]! - fine.times[0]!;
    const retimed: IHumanArmTrajectoryTransports = prepareHumanArmTrajectoryTransports(fine)(
      trajectory.read.x,
      trajectory.read.evaluation.failing,
    );
    if (retimed.ratio <= 1) {
      const x: number[][][] = retimed.x;
      const evaluation: IHumanArmTrajectoryModelEvaluation =
        trajectory.read.evaluate(x);
      if (evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE) {
        const rates: IHumanArmTrajectoryKnotRates = bounded(x);
        return {
          trajectories: problem.arms.map(
            (
              _: IHumanArmTrajectoryArm,
              a: number,
            ): IAutoMovieMotionHumanArmTrajectory.Trajectory =>
              prepareHumanArmTrajectoryPlayback(fine.setups, fine.times, x, a, rates),
          ),
          state: { times: [...fine.times], x, penalty: 0 },
        };
      }
    } else if (stretches)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "duration",
        value: span,
        feasible: {
          kind: "range",
          minimum: closeHumanArmPaceDuration(span * retimed.ratio),
          maximum: null,
          unit: "s",
        },
        reason: `the laid trajectory of the ${problem.arms.map((a: IHumanArmTrajectoryArm): string => a.side).join(" and ")} arm over the action moves faster than the law's own pace`,
        fix: "give the action more time",
      });
  } // A hold whose law prescribes the hand's pose at every instant (its site
  // and its asked attitude) leaves the arm one freedom an instant, the
  // elbow's swivel about the shoulder-wrist axis (Tolani, Goswami and
  // Badler 2000, section 3.2), so it is tracked, not optimised: the
  // analytic fit at each frame, its swivel the clear one nearest the frame
  // before (`HumanArmTrajectoryContactCircle`), as an animation system
  // tracks a prescribed effector path. The trajectory's hold is that fit
  // already; from the first frame of a prescribed hold the trajectory fails at,
  // the rest of that hold is tracked again. A frame where no swivel clears
  // the exact attitude, or none within a step of the frame before, leaves
  // the trajectory as it was laid: the hold's task limits bound points within
  // metres of the asked frame, never the attitude exactly, so the optimiser
  // may trade it within them, and the trajectory's own reading refuses what
  // they cannot hold.
  const prescribed = preparePrescribed(fine);
  const entered = prepareEntered(fine);
  function tracked(
    laid: IAdmittedHumanArmTrajectory,
    verdict: IHumanArmTrajectoryModelEvaluation,
  ): IAdmittedHumanArmTrajectory {
    if (fine.still) return laid;
    const x: number[][][] = laid.read.x.map((arm: number[][]): number[][] => [
      ...arm,
    ]);
    const changed: boolean[] = new Array<boolean>(fine.n).fill(false);
    for (let g: number = 1; g < fine.n; ++g) {
      if (!verdict.failing[g] || !prescribed(g)) continue;
      // The tracking leaves the hold's frame before; at the hold's first
      // frame, the clear swivel nearest the trajectory's own.
      let k: number = g;
      if (!prescribed(g - 1)) {
        for (let a: number = 0; a < x.length; ++a) {
          const clear: number[] | undefined = entered(a, k, x);
          // No swivel clears the exact asked pose: the trajectory stays as laid.
          if (clear === undefined) return laid;
          x[a]![k] = clear;
        }
        changed[k++] = true;
      }
      for (; k < fine.n && prescribed(k); ++k) {
        for (let a: number = 0; a < x.length; ++a) {
          const next: number[] | undefined = prepareHumanArmTrajectoryContactCircle(
            fine,
            a,
            k,
            k - 1,
          )(x[a]![k - 1]!)[0];
          // None clears the exact asked pose, or none within a step of the
          // frame before: the trajectory stays as laid.
          if (next === undefined) return laid;
          x[a]![k] = next;
        }
        changed[k] = true;
      }
      g = k;
    }
    if (!changed.some((c: boolean): boolean => c)) return laid;
    const evaluation: IHumanArmTrajectoryModelEvaluation = laid.read.evaluate(
      x,
      {
        reading: verdict,
        laid: changed,
      },
    );
    const rates: IHumanArmTrajectoryKnotRates = bounded(x);
    return {
      trajectories: problem.arms.map(
        (
          _: IHumanArmTrajectoryArm,
          a: number,
        ): IAutoMovieMotionHumanArmTrajectory.Trajectory =>
          prepareHumanArmTrajectoryPlayback(fine.setups, fine.times, x, a, rates),
      ),
      admitted: evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE,
      refused:
        evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE ? "" : evaluation.worst.term,
      read: { ...laid.read, x, evaluation },
    };
  }

  // A hold whose hand pose its law prescribes is tracked frame by frame
  // before anything is optimised (`tracked`): it needs no solve.
  const laidTrajectory: IAdmittedHumanArmTrajectory | undefined = trajectory;
  if (trajectory?.read.evaluation !== undefined) {
    trajectory = tracked(trajectory, trajectory.read.evaluation);
    if (trajectory.admitted)
      return {
        trajectories: trajectory.trajectories,
        state: { times: [...fine.times], x: trajectory.read.x, penalty: 0 },
      };
  }

  // The transports the trajectory still fails are keyed again in closed form
  // between its tracked holds (`prepareKeyedHumanArmTransports`) before
  // anything is optimised; the optimiser keeps a transport where a key's
  // admissible swivels are empty.
  if (
    trajectory !== undefined &&
    laidTrajectory !== undefined &&
    warm === undefined &&
    trajectory.read.evaluation !== undefined
  ) {
    const keyed: IHumanArmLaidTrajectoryRead | undefined =
      prepareKeyedHumanArmTransports(fine, prescribed)(
        laidTrajectory.read.x,
        trajectory.read,
        trajectory.read.evaluation,
      );
    if (keyed !== undefined) {
      const x: number[][][] = keyed.x;
      const rates: IHumanArmTrajectoryKnotRates = bounded(x);
      return {
        trajectories: problem.arms.map(
          (
            _: IHumanArmTrajectoryArm,
            a: number,
          ): IAutoMovieMotionHumanArmTrajectory.Trajectory =>
            prepareHumanArmTrajectoryPlayback(fine.setups, fine.times, x, a, rates),
        ),
        state: { times: [...fine.times], x, penalty: 0 },
      };
    }
  }

  // An earlier plan's solution of this action, read on its own knots as it
  // stands, is the plan where the model admits it there and on the frame
  // grid.
  let earlier: IHumanArmTrajectoryStretchSolution | undefined;
  if (warm !== undefined && warm.x.length === problem.arms.length) {
    const knotted: IHumanArmTrajectoryStretchKnots = placeHumanArmTrajectoryKnots(
      whole,
      snap(warm.times),
    );
    const c: IHumanArmTrajectoryModelContext = knotted.context;
    const seed: number[][][] = warm.x.map(
      (arm: readonly (readonly number[])[], a: number): number[][] => {
        const curve: ReturnType<typeof prepareHumanArmHermite> =
          prepareHumanArmHermite(warm.times, arm);
        const ranged = humanArmTrajectoryModelPrepareRanged(c, a);
        return knotted.knots.map((g: number, k: number): number[] =>
          k === 0
            ? [...c.rest[a]!]
            : k === c.n - 1 && !c.open
              ? [...c.back[a]!]
              : ranged(curve(grid[g]!).coordinates),
        );
      },
    );
    const rates: IHumanArmTrajectoryKnotRates = prepareBoundedHumanArmKnotRates(c)(
      seed,
    );
    evaluate ??= prepareHumanArmTrajectoryEvaluate(fine);
    const played: IHumanArmTrajectoryReading =
      prepareReadHumanArmTrajectoryAdmission(c, fine.times, evaluate)(
        seed,
        rates,
      );
    earlier = {
      ...knotted,
      x: seed,
      rates,
      evaluation: played.evaluation,
      penalty: warm.penalty,
      played,
    };
    if (isHumanArmTrajectoryStretchAdmitted(earlier)) return readHumanArmTrajectoryStretchPlayback(earlier);
  }

  // Bound the repair from the authored trajectory. A tracking attempt can move
  // other frames and shift the defects beyond the original neighbourhood.
  const repaired: IHumanArmTrajectorySolved | undefined =
    laidTrajectory === undefined ||
    warm !== undefined ||
    laidTrajectory.refused === "speed"
      ? undefined
      : repair(
          fine,
          problem,
          laidTrajectory,
          trajectory === laidTrajectory ? undefined : trajectory?.read.x,
          bounded,
        );
  if (repaired !== undefined) return repaired;

  // Establish feasible hold positions before planning a route. The earlier
  // iterate or the laid trajectory supplies seeds for the hold's IK; RRT-Connect
  // supplies the initial route when there is no earlier iterate.
  const from: IHumanArmTrajectoryStretchKnots = earlier ?? initial;
  const laid: number[][][] | undefined =
    trajectory === undefined
      ? undefined
      : prepareTraceHumanArmWaypoints(from.context)(trajectory.trajectories);
  const pinned: IHumanArmSeedHolds = humanArmSeedPrepareHolds(
    from.problem,
    from.context,
  )(earlier?.x ?? laid);
  const seed: number[][][] =
    earlier?.x ?? humanArmSeedPrepareSeed(from.context, fine)(pinned);
  const solved: IHumanArmTrajectoryStretchSolution = optimiseHumanArmTrajectoryStretch(
    whole,
    from,
    seed,
    earlier?.penalty,
    pinned,
    evaluate,
  );
  if (!isHumanArmTrajectoryStretchAdmitted(solved)) {
    const paceOnly: boolean =
      solved.played.evaluation.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE &&
      solved.played.evaluation.worst.axis === "duration";
    const paced =
      stretches && paceOnly
        ? HumanArmTrajectoryPaced(whole, solved)
        : undefined;
    if (paced !== undefined) {
      told.state = paced.state;
      throw paced.refusal;
    }
    const { refusal, state } = readHumanArmTrajectoryStretchRefusal(whole, solved);
    if (state !== undefined) told.state = state;
    throw refusal;
  }
  return readHumanArmTrajectoryStretchPlayback(solved);
}

/**
 * Repair interior defects on the laid trajectory's own frame grid. The ends of
 * each repair keep their original coordinates and their neighbours beyond
 * them. Every frame of a candidate is admitted again on the original grid,
 * including the joins and the law's pace.
 */
function repair(
  fine: IHumanArmTrajectoryModelContext,
  problem: IHumanArmTrajectoryProblem,
  trajectory: IAdmittedHumanArmTrajectory,
  tracked: number[][][] | undefined,
  bounded: ReturnType<typeof prepareBoundedHumanArmKnotRates>,
): IHumanArmTrajectorySolved | undefined {
  const failed: readonly boolean[] | undefined =
    trajectory.read.evaluation?.failing;
  if (failed === undefined || fine.still || failed[0] || failed[fine.n - 1])
    return undefined;

  type IWindow = { from: number; to: number };
  // Start with two frames around a defect, leaving a movable neighbour
  // before the fixed join. A distinct tracked branch can start a wider
  // final attempt with enough room to join the laid trajectory at both ends.
  const margins: readonly number[] = tracked === undefined ? [2, 4] : [2, 4, 8];
  for (const margin of margins) {
    const windows: IWindow[] = [];
    for (let k: number = 1; k + 1 < fine.n; ++k) {
      if (!failed[k]) continue;
      const from: number = Math.max(0, k - margin);
      const to: number = Math.min(fine.n - 1, k + margin);
      const previous: IWindow | undefined = windows.at(-1);
      if (previous === undefined || previous.to < from)
        windows.push({ from, to });
      else previous.to = to;
    }
    const frames: number = windows.reduce(
      (count: number, window: IWindow): number =>
        count + window.to - window.from + 1,
      0,
    );
    if (frames === 0 || 2 * frames >= fine.n) return undefined;

    const x: number[][][] = trajectory.read.x.map(
      (arm: number[][]): number[][] => [...arm],
    );
    let complete: boolean = true;
    for (const { from, to } of windows) {
      const selected: number[] = Array.from(
        { length: to - from + 1 },
        (_, i: number): number => from + i,
      );
      const window: IHumanArmTrajectoryModelContext | undefined = windowHumanArmTrajectoryContext(
        fine,
        selected,
        false,
      );
      if (window === undefined) {
        complete = false;
        break;
      }
      const local: IHumanArmTrajectoryModelContext = {
        ...window,
        open: false,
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
      const seed: number[][][] =
        margin === 8 && tracked !== undefined
          ? x.map((arm: number[][], a: number): number[][] => [
              arm[from]!,
              ...tracked[a]!.slice(from + 1, to),
              arm[to]!,
            ])
          : x.map((arm: number[][]): number[][] => arm.slice(from, to + 1));
      const answer = prepareOptimise(local)(seed);
      if (answer.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE) {
        complete = false;
        break;
      }
      for (let a: number = 0; a < x.length; ++a)
        for (let k: number = from + 1; k < to; ++k)
          x[a]![k] = answer.x[a]![k - from]!;
    }
    if (
      !complete ||
      trajectory.read.evaluate(x).worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE
    )
      continue;
    const rates: IHumanArmTrajectoryKnotRates = bounded(x);
    return {
      trajectories: problem.arms.map(
        (
          _: IHumanArmTrajectoryArm,
          a: number,
        ): IAutoMovieMotionHumanArmTrajectory.Trajectory =>
          prepareHumanArmTrajectoryPlayback(fine.setups, fine.times, x, a, rates),
      ),
      state: { times: [...fine.times], x, penalty: 0 },
    };
  }
  return undefined;
}

/**
 * The refusal of a span whose fixed first instant, each arm's rest, lies inside
 * a body past what the admission allows: the reading the solve makes at every
 * inner waypoint (`HumanArmTrajectoryPairs`: each part's deepest probe, the
 * body's corners in the arm, the two arms in each other), made once at the
 * instant it never reads, since no solve moves it. A declared rest touches by
 * design and is not read. None where every rest is clear.
 */
function restInside(
  c: IHumanArmTrajectoryModelContext,
  problem: IHumanArmTrajectoryProblem,
): AutoMovieMotionHumanRefusal | undefined {
  const at: string = c.times[0]!.toFixed(3);
  const namePair: ReturnType<typeof prepareNameArmTrajectoryPair> =
    prepareNameArmTrajectoryPair(c);
  const placed: IAutoMovieMotionHumanArmGeometry.IPlaced[] = c.rest.map(
    (rest: number[], a: number): IAutoMovieMotionHumanArmGeometry.IPlaced =>
      preparePlaceHumanArm(c.setups[a]!, true)(c.frames[a]![0]!)(rest),
  );
  function refuse(
    a: number,
    short: number,
    what: string,
  ): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "region",
      value: short,
      feasible: null,
      reason: `the ${problem.arms[a]!.side} arm leaves the action from inside a body: ${what} at ${at} s, the instant the action is entered`,
      fix: "enter the action with the arm clear of the body, or plan it from where the arm is shown",
    });
  }
  for (let a: number = 0; a < placed.length; ++a) {
    for (const pair of humanArmTrajectoryPairsPrepareDeepest(c, a, 0)(0)(placed[a]!))
      if (!pair.rested && pair.short - HUMAN_ARM_TRAJECTORY_SKIN > HUMAN_ARM_TRAJECTORY_TOLERANCE)
        return refuse(
          a,
          pair.short,
          `${namePair(a, 0, pair.probe, pair.shape)} ${pair.short.toFixed(1)} mm deep`,
        );
    for (const pair of prepareEmbedded(c, a, 0)(0)(placed[a]!))
      if (!pair.rested && pair.short - HUMAN_ARM_TRAJECTORY_SKIN > HUMAN_ARM_TRAJECTORY_TOLERANCE)
        return refuse(
          a,
          pair.short,
          `the body's ${pair.bone} ${pair.short.toFixed(1)} mm inside the arm's ${pair.shape.bone}`,
        );
  }
  if (placed.length === 2)
    for (const pair of prepareCrossing(c, 0)(0)(placed[0]!, placed[1]!))
      if (!pair.rested && pair.short - HUMAN_ARM_TRAJECTORY_SKIN > HUMAN_ARM_TRAJECTORY_TOLERANCE)
        return refuse(
          pair.a,
          pair.short,
          `probe ${pair.probe} ${pair.short.toFixed(1)} mm inside the other arm's ${pair.bone}`,
        );
  return undefined;
}

/**
 * Whether every arm's site at a frame prescribes the hand's pose: a site with
 * its asked attitude, on nothing that moves with another arm.
 */
function preparePrescribed(
  c: IHumanArmTrajectoryModelContext,
): (g: number) => boolean {
  const holds: boolean[] = Array.from(
    { length: c.n },
    (_: unknown, g: number): boolean =>
      c.sites.every((sites: readonly (IHumanArmTrajectoryModelSite | undefined)[]): boolean => {
        const site: IHumanArmTrajectoryModelSite | undefined = sites[g];
        return (
          site !== undefined &&
          site.rotation !== undefined &&
          site.on === undefined
        );
      }),
  );
  return (g: number): boolean => holds[g] === true;
}

/**
 * An arm's configuration at a prescribed hold's first frame: of the clear
 * swivels there, the one nearest the trajectory's own; none where no swivel is
 * clear.
 */
function prepareEntered(
  c: IHumanArmTrajectoryModelContext,
): (
  a: number,
  k: number,
  x: readonly (readonly number[][])[],
) => number[] | undefined {
  return (
    a: number,
    k: number,
    x: readonly (readonly number[][])[],
  ): number[] | undefined => {
    const own: readonly number[] = x[a]![k]!;
    let best: number[] | undefined;
    let least: number = Infinity;
    for (const q of prepareHumanArmTrajectoryContactCircle(c, a, k)(own)) {
      let d: number = 0;
      for (let i: number = 0; i < q.length; ++i) d += (q[i]! - own[i]!) ** 2;
      if (d < least) {
        least = d;
        best = q;
      }
    }
    return best;
  };
}
