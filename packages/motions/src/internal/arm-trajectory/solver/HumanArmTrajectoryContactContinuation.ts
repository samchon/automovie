import {
  AutoMovieCoreMath,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmContactConfigurations } from "../../arm-contact/HumanArmContactConfigurations";
import { preparePinnedHumanArmContact } from "../../arm-contact/preparePinnedHumanArmContact";
import { prepareDecodeHumanArm } from "../../arm-placement/prepareDecodeHumanArm";
import { prepareResolveHumanArmChain } from "../../arm-placement/prepareResolveHumanArmChain";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import { prepareRanged as humanArmTrajectoryModelPrepareRanged } from "../human-arm-trajectory-model/prepareRanged";
import { angle as humanArmTrajectoryPairsAngle } from "../human-arm-trajectory-pairs/angle";
import { preparePad as humanArmTrajectoryPairsPreparePad } from "../human-arm-trajectory-pairs/preparePad";
import type { IArm as IHumanArmTrajectoryArm } from "../human-arm-trajectory/IArm";
import type { IProblem as IHumanArmTrajectoryProblem } from "../human-arm-trajectory/IProblem";
import { windowHumanArmTrajectoryContext } from "../kinematics/windowHumanArmTrajectoryContext";
import {
  prepareHumanArmTrajectoryContactCircle,
} from "../prepareHumanArmTrajectoryContactCircle";
import { prepareReadHumanArmTravelStep } from "../prepareReadHumanArmTravelStep";
import { prepareSolveHumanArmDifferentialStep } from "../prepareSolveHumanArmDifferentialStep";
import { HUMAN_ARM_TRAJECTORY_SPEED } from "../timing/HUMAN_ARM_TRAJECTORY_SPEED";
import type { IOptimised as IHumanArmOptimiserOptimised } from "../timing/human-arm-optimiser/IOptimised";
import { prepareOptimise } from "../timing/human-arm-optimiser/prepareOptimise";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";
import { readmitHumanArmTrajectory } from "./readmitHumanArmTrajectory";

/**
 * Trace each feasible endpoint swivel component towards an admitted hold in
 * both time directions. Uses the original trajectory's physical limits, including
 * its time-dependent pace, for the final whole-trajectory admission. Every frame
 * it replaces keeps the hand's frame its site asks, a preferred rotation no
 * worse than the trajectory it repairs (`keeps`); where none can, the trajectory is
 * left to the solve, which weighs the preference.
 * Parameter held: The waypoint indices of the original hold.
 * Parameter trajectory: The original trajectory and its prepared canonical problem.
 * Parameter tempo: The explicit replan's duration multiplier.
 * Returns: The new admitted trajectory when continuation finds one.
 */
export function HumanArmTrajectoryContactContinuation(
  held: readonly number[],
  trajectory: IAdmittedHumanArmTrajectory,
  tempo?: number,
): IAdmittedHumanArmTrajectory {
  const evaluated: IHumanArmTrajectoryModelEvaluation | undefined = trajectory.read.evaluation;
  if (trajectory.admitted || evaluated === undefined) return trajectory;
  // Bound after narrowing: the hoisted helpers below read it.
  const previous: IHumanArmTrajectoryModelEvaluation = evaluated;
  // Interior-only failures already have two fixed boundaries for the
  // trajectory owner's local splice. Reconstruct an endpoint branch only
  // when one of the held endpoints actually belongs to a failed interval.
  if (!previous.failing[held[0]!] && !previous.failing[held[held.length - 1]!])
    return trajectory;
  const c: IHumanArmTrajectoryModelContext = trajectory.read.context;
  let first: number = 0;
  let length: number = 0;
  let run: number = 0;
  for (const k of held) {
    run = previous.failing[k] ? 0 : run + 1;
    if (run > length) {
      first = k - run + 1;
      length = run;
    }
  }
  if (length === 0 || length === held.length) return trajectory;
  // A frame this continuation replaces keeps the hand's frame its site asks.
  // A declared freedom holds it to `T.TURN` past the free turns
  // (`HumanArmTrajectoryContactCircle.pinned`). A rotation asked without one
  // is the objective's preference (`HUMAN_ARM_TRAJECTORY_ROTATION`), which
  // the readmission does not weigh, so a replaced frame turns the hand no
  // farther off it than the trajectory it repairs did there: a path change is
  // kept only where it is valid and no costlier than what it replaces (OMPL
  // `PathSimplifier::perturbPath` and `shortcutPath`, github.com/ompl/ompl
  // src/ompl/geometric/src/PathSimplifier.cpp lines 573-603 and 402-425 at
  // commit 8aac764d8497befd46c85908a9708999807b2926, BSD-3-Clause), read
  // frame by frame as the objective reads the turn.
  const rotationLimits: (ReturnType<typeof prepareKeeps> | undefined)[][] =
    c.setups.map((): (ReturnType<typeof prepareKeeps> | undefined)[] => []);
  function keeps(a: number, k: number, q: readonly number[]): boolean {
    return (rotationLimits[a]![k] ??= prepareKeeps(
      c,
      a,
      k,
      trajectory.read.x[a]![k]!,
    ))(q);
  }
  const ranged: readonly ReturnType<
    typeof humanArmTrajectoryModelPrepareRanged
  >[] = c.setups.map(
    (
      _: IAutoMovieMotionHumanArmGeometry.ISetup,
      a: number,
    ): ReturnType<typeof humanArmTrajectoryModelPrepareRanged> =>
      humanArmTrajectoryModelPrepareRanged(c, a),
  );
  const canonical: IHumanArmTrajectoryProblem = trajectory.read.problem;

  // Retain the original geometry and allowances at each physical instant.
  function subcontext(
    frames: readonly number[],
    still: boolean,
  ): IHumanArmTrajectoryModelContext {
    return (
      windowHumanArmTrajectoryContext(c, frames, still) ??
      trajectory.read.of(
        {
          ...canonical,
          still,
          times: frames.map((i: number): number => c.times[i]!),
          bases: frames.map((i: number) => canonical.bases[i]!),
          arms: canonical.arms.map(
            (arm: IHumanArmTrajectoryArm): IHumanArmTrajectoryArm => ({
              ...arm,
              sites: frames.map((i: number) => arm.sites[i]),
            }),
          ),
        },
        c,
      )
    );
  }
  function follow(
    x: number[][][],
    boundary: number,
    terminal: number,
    other: number,
  ): IFollowed | undefined {
    if (boundary === terminal) return { join: boundary, x };
    const direction: number = Math.sign(boundary - terminal);
    const point: IHumanArmTrajectoryModelContext = subcontext(
      [Math.max(0, terminal - 1), terminal, Math.min(c.n - 1, terminal + 1)],
      true,
    );
    const members: number[][][] = [];
    for (let a: number = 0; a < x.length; ++a) {
      // An end the earlier reading admits keeps its own pose first: the
      // transport beyond it is the one the action's pace was measured on
      // (`readmitHumanArmTrajectory` keeps that pace). Another member
      // of its component lays another transport over the same seconds, and
      // one longer than the original moves faster than that pace, which the
      // readmission refuses (Hollerbach and Flash 1982: a longer path at
      // the same pace takes longer).
      const choices: number[][] =
        previous.failing[terminal] || !keeps(a, terminal, x[a]![terminal]!)
          ? []
          : [[...x[a]![terminal]!]];
      const circle: ReturnType<typeof prepareHumanArmTrajectoryContactCircle> =
        prepareHumanArmTrajectoryContactCircle(c, a, terminal);
      const references: number[][] = [];
      for (const candidateRef of [
        x[a]![boundary]!,
        x[a]![terminal]!,
        c.rest[a]!,
      ]) {
        if (
          !references.some((seen: number[]): boolean =>
            seen.every((v: number, d: number): boolean => v === candidateRef[d]),
          )
        )
          references.push(candidateRef);
      }
      for (const reference of references) {
        for (const q of circle(reference))
          if (
            !choices.some((known: number[]): boolean =>
              known.every((v: number, d: number): boolean => v === q[d]),
            )
          )
            choices.push(q);
        // `circle(reference)` sweeps all 360° of the site's fixed-hand circle
        // across both flexion branches; once clear components are found from
        // the boundary reference, additional references only re-sweep the same
        // circle at shifted phase centers.
        if (choices.length !== 0) break;
      }
      if (choices.length === 0) return undefined;
      members.push(choices);
    }
    const frames: number[] = Array.from(
      { length: Math.abs(boundary - terminal) + 1 },
      (_: unknown, i: number): number => terminal + i * direction,
    );
    // The span on its own clock, run from the terminal whichever way it goes.
    const origin: number = c.times[terminal]!;
    const along: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
      prepareHumanArmTrajectoryEvaluate(
        {
          ...subcontext(frames, false),
          times: frames.map(
            (k: number): number => direction * (c.times[k]! - origin),
          ),
          speed: (t: number): number => c.speed(origin + direction * t),
        },
        undefined,
        HUMAN_ARM_TRAJECTORY_TOLERANCE,
      );
    const ending: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
      prepareHumanArmTrajectoryEvaluate(
        point,
        undefined,
        HUMAN_ARM_TRAJECTORY_TOLERANCE,
      );
    const curveTo: ReturnType<typeof prepareEndpointCurve> =
      prepareEndpointCurve(c, x, frames);
    const intervals: IInterval[] = Array.from(
      { length: (other - terminal) * direction },
      (_: unknown, i: number): IInterval => {
        const from: number = terminal + i * direction;
        const k: number = from + direction;
        const next: number = k + direction;
        const pace: number = c.speed((c.times[k]! + c.times[from]!) / 2);
        return { pace, from, k, next, circles: [] };
      },
    );
    // Each disconnected component gets an independent continuation.
    for (const end of HumanArmContactConfigurations(members)) {
      const at: number[][][] = end.map((q: number[], a: number): number[][] => [
        point.rest[a]!,
        q,
        point.back[a]!,
      ]);
      if (ending(at).worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE) continue;
      // Try a Hermite span with the original adjoining physical rates.
      // Exact frame sites and swept intervals decide how much can be taken
      // directly; only the remainder needs scored swivels or a local solve.
      const curve: number[][][] = curveTo(end);
      const inspected: IHumanArmTrajectoryModelEvaluation = along(curve);
      // A frame of a held contact keeps the hand's frame its site asks
      // (`keeps`), or the span fails there.
      let passed: number = 0;
      while (
        passed < frames.length &&
        !inspected.failing[passed] &&
        curve.every((arm: number[][], a: number): boolean => {
          const q: number[] = arm[passed]!;
          return (
            ranged[a]!(q).every(
              (angle: number, d: number): boolean => angle === q[d],
            ) && keeps(a, frames[passed]!, q)
          );
        })
      )
        ++passed;
      const prefix: number = Math.max(1, passed);
      for (const count of prefix === 1 ? [1] : [prefix, 1]) {
        const path: number[][][] = curve.map((arm: number[][]): number[][] =>
          arm.slice(0, count),
        );
        if (count === frames.length)
          return {
            join: boundary,
            x: replaced(x, path, terminal, direction, count - 1),
          };
        let join: number | undefined;
        let best: number = Infinity;
        let approach: number = 0;
        for (
          let k: number = terminal + count * direction;
          direction * (k - other) <= 0;
          k += direction
        ) {
          const interval: IInterval =
            intervals[(k - terminal) * direction - 1]!;
          // Keep the authored pace readings in order. A Hermite prefix or
          // an early join can skip whole intervals. Only bind their geometry
          // when a branch first reaches them, then judge each path separately.
          const local: IHumanArmTrajectoryModelContext = (interval.local ??= {
            ...subcontext([interval.from, k], false),
            times: [0, Math.abs(c.times[k]! - c.times[interval.from]!)],
            speed: (): number => interval.pace,
          });
          const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
            (interval.evaluate ??= prepareHumanArmTrajectoryEvaluate(
              local,
              undefined,
              HUMAN_ARM_TRAJECTORY_TOLERANCE,
            ));
          const fastest: ReturnType<typeof prepareFastest> =
            (interval.fastest ??= prepareFastest(c, interval.from, interval.k));
          const last: number[][] = path.map(
            (arm: number[][]): number[] => arm[arm.length - 1]!,
          );
          const joined: number[][][] = last.map(
            (q: number[], a: number): number[][] => [q, x[a]![k]!],
          );
          if (direction * (k - boundary) >= 0) {
            const meeting: IHumanArmTrajectoryModelEvaluation =
              evaluate(joined);
            if (meeting.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE) {
              const speed: number = fastest(meeting.placed);
              if (speed < best) {
                best = speed;
                join = k;
              }
              // A join no faster than either adjacent natural step introduces
              // no new speed peak. Otherwise keep searching the admitted span
              // for the lowest-speed admissible seam. The original path's
              // speed as it leaves the step's end.
              const next: number = interval.next;
              const departure: number = (interval.departure ??=
                next >= 0 && next < c.n
                  ? prepareFastest(
                      c,
                      k,
                      next,
                    )(
                      previous.placed.map(
                        (
                          arm: IAutoMovieMotionHumanArmGeometry.IPlaced[],
                        ): IAutoMovieMotionHumanArmGeometry.IPlaced[] => [
                          arm[k]!,
                          arm[next]!,
                        ],
                      ),
                    )
                  : 0);
              if (speed <= Math.max(approach, departure)) break;
            }
          }
          // A held contact whose frame no clear swivel keeps ends the
          // continuation there: no other step may turn the hand off it.
          const seeds: ISeed[] = last.map((q: number[], a: number): ISeed => {
            const circles: ReturnType<typeof prepareHumanArmTrajectoryContactCircle> =
              (interval.circles[a] ??= prepareHumanArmTrajectoryContactCircle(
                c,
                a,
                k,
                interval.from,
              ));
            const circle: number[] | undefined = circles(q)[0];
            if (circle !== undefined)
              return { pair: [q, circle], unpinned: false };
            const site: IHumanArmTrajectoryModelSite | undefined =
              c.sites[a]![k];
            if (site === undefined || site.on !== undefined)
              return { pair: [q, x[a]![k]!], unpinned: false };
            const steps: NonNullable<IInterval["freeSiteSteps"]> =
              (interval.freeSiteSteps ??= []);
            const step: ReturnType<typeof prepareFreeSiteStep> =
              (steps[a] ??= prepareFreeSiteStep(
                c.setups[a]!,
                c.frames[a]![k]!,
                site,
                ranged[a]!,
              ));
            return {
              pair: [q, step(q)],
              unpinned: site.rotation !== undefined,
            };
          });
          if (seeds.some(({ unpinned }: ISeed): boolean => unpinned)) break;
          const seed: number[][][] = seeds.map(
            ({ pair }: ISeed): number[][] => pair,
          );
          let tracked: number[][][] = seed;
          let measured: IHumanArmTrajectoryModelEvaluation = evaluate(seed);
          if (measured.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE) {
            const optimise: ReturnType<typeof prepareOptimise> =
              (interval.optimise ??= prepareOptimise(local));
            const fit: IHumanArmOptimiserOptimised = optimise(seed);
            if (fit.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE)
              break;
            tracked = fit.x;
            measured = fit.evaluation;
          }
          // A swivel or a local solve may trade the hand's frame; a held
          // contact's frame it turns off (`keeps`) ends the span.
          if (
            tracked.some(
              (arm: number[][], a: number): boolean =>
                !keeps(a, k, arm[1]!),
            )
          )
            break;
          approach = fastest(measured.placed);
          tracked.forEach((arm: number[][], a: number): void => {
            path[a]!.push(arm[1]!);
          });
        }
        if (join !== undefined)
          return {
            join,
            x: replaced(
              x,
              path,
              terminal,
              direction,
              Math.abs(join - terminal),
            ),
          };
      }
    }
    return undefined;
  }
  const last: number = first + length - 1;
  const joined: IFollowed | undefined = follow(
    trajectory.read.x,
    first,
    held[0]!,
    last,
  );
  const traced: IFollowed | undefined =
    joined === undefined
      ? undefined
      : follow(joined.x, last, held[held.length - 1]!, joined.join);
  if (traced === undefined) return trajectory;
  const candidate: IAdmittedHumanArmTrajectory =
    readmitHumanArmTrajectory(
      trajectory,
      traced.x.map((arm: number[][], a: number) => {
        const decode: ReturnType<typeof prepareDecodeHumanArm> =
          prepareDecodeHumanArm(c.setups[a]!);
        return arm.map(
          (
            q: number[],
            k: number,
          ): IAutoMovieMotionHumanArmClearance.IArm | undefined =>
            k >= held[0]! && k <= held[held.length - 1]!
              ? decode(q)
              : undefined,
        );
      }),
      tempo,
    );
  return candidate.admitted ? candidate : trajectory;
}

/**
 * A trajectory with one end's component followed into it.
 */
interface IFollowed {
  /**
   * The waypoint it meets the trajectory at.
   */
  join: number;

  /**
   * Each arm's coordinates at each waypoint.
   */
  x: number[][][];
}

/**
 * One frame step of a followed span.
 */
interface IInterval {
  /**
   * The step's own context, which its reading and a local solve read.
   */
  local?: IHumanArmTrajectoryModelContext;

  /** Speed bound sampled at the physical midpoint of the step. */
  pace: number;

  /**
   * The waypoint the step starts at.
   */
  from: number;

  /**
   * The waypoint it ends at.
   */
  k: number;

  /**
   * The waypoint after it, along the span.
   */
  next: number;

  /**
   * Readers bound on first use with this step's fixed geometry and clock.
   */
  evaluate?: ReturnType<typeof prepareHumanArmTrajectoryEvaluate>;
  fastest?: ReturnType<typeof prepareFastest>;
  circles: (ReturnType<typeof prepareHumanArmTrajectoryContactCircle> | undefined)[];
  freeSiteSteps?: (ReturnType<typeof prepareFreeSiteStep> | undefined)[];
  optimise?: ReturnType<typeof prepareOptimise>;

  /**
   * The speed of the original trajectory as it leaves this step's end.
   */
  departure?: number;
}

/**
 * An arm's seed over one frame step.
 */
interface ISeed {
  /**
   * Its coordinates at the step's start and end.
   */
  pair: number[][];

  /**
   * Whether no clear swivel keeps its held contact's frame.
   */
  unpinned: boolean;
}

/**
 * A trajectory's coordinates with a path's first rows in their places, from its
 * terminal on.
 */
function replaced(
  x: readonly (readonly (readonly number[])[])[],
  path: readonly (readonly number[][])[],
  terminal: number,
  direction: number,
  count: number,
): number[][][] {
  return x.map((arm: readonly (readonly number[])[], a: number): number[][] =>
    arm.map((q: readonly number[], k: number): number[] => {
      const j: number = (k - terminal) * direction;
      return j >= 0 && j < count ? path[a]![j]! : [...q];
    }),
  );
}

/**
 * Bind the differential seed for a free site on one interval's frame.
 * Each candidate provides its own coordinates for the wrist and Jacobian.
 */
function prepareFreeSiteStep(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  { point, contact }: Pick<IHumanArmTrajectoryModelSite, "point" | "contact">,
  ranged: ReturnType<typeof humanArmTrajectoryModelPrepareRanged>,
): (q: readonly number[]) => number[] {
  const resolve: ReturnType<ReturnType<typeof prepareResolveHumanArmChain>> =
    prepareResolveHumanArmChain(setup)(frame);
  const pad: ReturnType<typeof humanArmTrajectoryPairsPreparePad> =
    humanArmTrajectoryPairsPreparePad(contact);
  const stepAt: ReturnType<ReturnType<typeof prepareSolveHumanArmDifferentialStep>> =
    prepareSolveHumanArmDifferentialStep(setup, contact)(frame);
  return (q: readonly number[]): number[] => {
    const error: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      point,
      pad(resolve(q)),
    );
    const step: number[] = stepAt(q, error);
    return ranged(q.map((v: number, d: number): number => v + step[d]!));
  };
}

/**
 * Whether a frame's coordinates keep the hand's frame its site asks, or turn it
 * no farther off than the ones they replace.
 */
function prepareKeeps(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  k: number,
  before: readonly number[],
): (q: readonly number[]) => boolean {
  const site: IHumanArmTrajectoryModelSite | undefined = c.sites[a]![k];
  if (
    site === undefined ||
    site.on !== undefined ||
    site.rotation === undefined
  )
    return (): boolean => true;
  if (site.freedom !== undefined) return preparePinnedHumanArmContact(c, a, k);
  const turned: ReturnType<typeof prepareTurned> = prepareTurned(
    c,
    a,
    k,
    site.rotation,
  );
  const most: number =
    (before.length === 0 ? 0 : turned(before)) + AutoMovieCoreRomTolerance;
  return (q: readonly number[]): boolean => turned(q) <= most;
}

/**
 * How far, degrees, an arm's hand at a frame turns off the rotation its site
 * asks.
 */
function prepareTurned(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  k: number,
  rotation: IAutoMovieQuaternion,
): (q: readonly number[]) => number {
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = c.setups[a]!;
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const resolve: ReturnType<ReturnType<typeof prepareResolveHumanArmChain>> =
    prepareResolveHumanArmChain(setup)(frame);
  return (q: readonly number[]): number =>
    humanArmTrajectoryPairsAngle(resolve(q).hand, rotation);
}

/**
 * Sample one Hermite segment, matching the source's adjacent coordinate rates
 * in seconds.
 */
function prepareEndpointCurve(
  c: IHumanArmTrajectoryModelContext,
  x: readonly number[][][],
  frames: readonly number[],
): (endpoint: readonly number[][]) => number[][][] {
  const left: number = frames[0]!;
  const right: number = frames[frames.length - 1]!;
  const direction: number = Math.sign(right - left);
  const prior: number = Math.max(0, Math.min(c.n - 1, left - direction));
  const before: number = Math.max(0, right - 1);
  const after: number = Math.min(c.n - 1, right + 1);
  const start: number = c.times[left]!;
  const span: number = c.times[right]! - start;
  const us: readonly number[] = frames.map(
    (k: number): number => (c.times[k]! - start) / span,
  );
  const ends: readonly ICurveEnd[] = x.map(
    (arm: number[][]): ICurveEnd => ({
      row: arm[right]!,
      startRates: arm[left]!.map((angle: number, d: number): number =>
        left === prior
          ? 0
          : (angle - arm[prior]![d]!) / (start - c.times[prior]!),
      ),
      endRates: arm[right]!.map(
        (_: number, d: number): number =>
          (arm[after]![d]! - arm[before]![d]!) /
          (c.times[after]! - c.times[before]!),
      ),
    }),
  );
  return (endpoint: readonly number[][]): number[][][] =>
    ends.map(
      ({ row, startRates, endRates }: ICurveEnd, a: number): number[][] => {
        const q: number[] = endpoint[a]!;
        if (us.length === 2) return [q, row];
        const curves: ((u: number) => number)[] = q.map(
          (angle: number, d: number): ((u: number) => number) =>
            AutoMovieCoreMath.prepareCubicHermiteValue(
              angle,
              startRates[d]!,
              row[d]!,
              endRates[d]!,
              span,
            ),
        );
        return us.map((u: number, i: number): number[] =>
          i === 0
            ? q
            : i === us.length - 1
              ? row
              : curves.map((curve) => curve(u)),
        );
      },
    );
}

/**
 * One arm's fixed end of a curve and the rates it runs between.
 */
interface ICurveEnd {
  /**
   * The arm's coordinates where the curve ends.
   */
  row: number[];

  /**
   * Its rates where the curve starts, units a second.
   */
  startRates: readonly number[];

  /**
   * Its rates where the curve ends.
   */
  endRates: readonly number[];
}

/**
 * Peak native probe speed across one tested transition in either direction.
 */
function prepareFastest(
  c: IHumanArmTrajectoryModelContext,
  from: number,
  to: number,
): (
  placed: readonly (readonly IAutoMovieMotionHumanArmGeometry.IPlaced[])[],
) => number {
  const duration: number = Math.abs(c.times[to]! - c.times[from]!);
  const steps: readonly ReturnType<typeof prepareReadHumanArmTravelStep>[] =
    c.frames.map(
      (
        arm: readonly IAutoMovieMotionHumanArmGeometry.IFrame[],
      ): ReturnType<typeof prepareReadHumanArmTravelStep> =>
        prepareReadHumanArmTravelStep(arm[from]!, arm[to]!),
    );
  return (
    placed: readonly (readonly IAutoMovieMotionHumanArmGeometry.IPlaced[])[],
  ): number => {
    let distance: number = 0;
    for (let a: number = 0; a < placed.length; ++a)
      for (const probe of HUMAN_ARM_TRAJECTORY_SPEED)
        distance = Math.max(
          distance,
          AutoMovieCoreVector3.length(
            steps[a]!(
              placed[a]![0]!.probes[probe]![0],
              placed[a]![1]!.probes[probe]![0],
            ),
          ),
        );
    return distance / duration;
  };
}
