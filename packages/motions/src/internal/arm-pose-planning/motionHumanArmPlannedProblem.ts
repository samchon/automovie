import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineHingedArmSwivel,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmObservationSite } from "../arm-observation/prepareHumanArmObservationSite";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import type { ISite as IHumanArmTrajectoryModelSite } from "../arm-trajectory/human-arm-trajectory-model/ISite";
import type { IArm as IHumanArmTrajectoryArm } from "../arm-trajectory/human-arm-trajectory/IArm";
import type { IProblem as IHumanArmTrajectoryProblem } from "../arm-trajectory/human-arm-trajectory/IProblem";
import { humanArmRideGripped } from "../arm-trajectory/humanArmRideGripped";
import { prepareHumanArmRideRiding } from "../arm-trajectory/prepareHumanArmRideRiding";
import { prepareHumanAdaptiveKnots } from "../posture-curves/prepareHumanAdaptiveKnots";
import { HUMAN_ARM_PLANNED_STEP } from "./HUMAN_ARM_PLANNED_STEP";
import type { IHumanArmPlannedProblemReaders } from "./IHumanArmPlannedProblemReaders";
import type { IHumanArmPlannedProblemScope } from "./IHumanArmPlannedProblemScope";
import { prepareFitHumanLimb } from "./prepareFitHumanLimb";

/**
 * The trajectory problem of an arms' plan
 * (`AutoMovieMotionHumanArmPlanned.planned`): the optimiser's first waypoints,
 * the reach and the return spaced by the arc their blend covers and the hold at
 * the least spacing, each knot and each arm's own hold a waypoint of its own;
 * and the problem over any waypoints, each arm's site read once per instant, a
 * site on a segment of another arm of the group riding that arm. Read from the
 * plan's body, span, arms, readings, borrowed reader and spacing.
 * Parameter scope: What the plan builds its problem from.
 * Returns: The waypoints' cut and the problem, at each arm's own fit at the
 * hold's start where one is given: the optimiser's seed's first start, fitted
 * only once the laid trajectory is refused, since an admitted trajectory reads
 * no guess.
 */
export function motionHumanArmPlannedProblem(
  scope: IHumanArmPlannedProblemScope,
): IHumanArmPlannedProblemReaders {
  const {
    body,
    span,
    carries,
    at,
    aimed,
    base,
    holding,
    travel,
    least,
    spacing,
  }: IHumanArmPlannedProblemScope = scope;

  function spaced(length: number, arc: number): number {
    return Math.min(
      Math.ceil(length / STEP),
      Math.max(
        Math.ceil(length * least),
        Math.min(Math.ceil(arc / spacing), TRANSPORT),
        1,
      ),
    );
  }
  const arms: readonly IArm[] = carries.map(
    (c: IAutoMovieMotionHumanArmPlanned.IPlanned, a: number): IArm => ({
      carry: c,
      goal: aimed(a),
      held: holding(c),
      site: prepareHumanArmObservationSite(body, c),
      angles: prepareHumanArmAnglesAngles(c.side),
    }),
  );
  // The instants strictly inside a hold where its holding arms' sites need a
  // knot: AutoKnots on every holding arm's goal point, millimetres, to the
  // narrowest of their sites' discs, the allowance each hand has about its
  // site (AutoMovieMotionHumanArmObservation).
  const disc: number =
    1000 *
    Math.min(
      ...carries.map(
        (c: IAutoMovieMotionHumanArmPlanned.IPlanned): number =>
          c.disc ?? AutoMovieEngineFilmTolerance.SELF,
      ),
    );
  function moving(start: number, end: number): number[] {
    return prepareHumanAdaptiveKnots({
      start,
      end,
      evaluate: (t: number): number[] =>
        arms.flatMap(({ goal, held }: IArm): number[] => {
          if (!held(t)) return [0, 0, 0];
          const point: IAutoMovieVector3 = goal(t).point;
          return [1000 * point.x, 1000 * point.y, 1000 * point.z];
        }),
      tolerance: {
        kind: "absolute",
        absolute: disc,
      },
      maxKnots: Math.max(6, Math.ceil((end - start) / STEP) + 1),
    }).times.filter((t: number): boolean => t > start && t < end);
  }
  // The optimiser's first waypoints, cut only when the laid trajectory is not
  // admitted. Each phrase is an interval cut into pieces, its own end left to
  // the next one; an empty interval (a hold that lasts to the end, a reach
  // that starts on its site) has no piece, and the last phrase closes on its
  // end itself.
  function waypoints(): number[] {
    const times: number[] = [
      ...cut(
        span.start,
        span.ready,
        spaced(span.ready - span.start, travel(1)(span.ready)),
      ),
      ...cut(
        span.ready,
        span.relax,
        span.relax > span.ready
          ? Math.max(1, Math.ceil((span.relax - span.ready) * least))
          : 0,
      ),
      ...cut(
        span.relax,
        span.end,
        spaced(span.end - span.relax, travel(-1)(span.relax)),
      ),
      span.end,
    ];
    // A hold's sites can move faster than the least density assumes (a
    // punch's fist, a push's palms): the hold also takes the knots AutoKnots
    // places on the sites' own path (Vitenti et al. 2024, arXiv:2412.13423;
    // `prepareHumanAdaptiveKnots`) to the solver's own millimetre
    // (`HUMAN_ARM_TRAJECTORY_TOLERANCE`), no finer than the frame grid, so
    // the trajectory meets a fast site on waypoints of its own instead of the
    // optimiser fighting an interpolant too coarse for it.
    if (span.relax > span.ready)
      for (const t of moving(span.ready, span.relax))
        if (!times.some((u: number): boolean => Math.abs(u - t) < 1e-9))
          times.push(t);
    // An arm's own hold begins and ends on waypoints of its own, and every
    // instant that carries a pose constraint (`ISpan.knots`) is a waypoint,
    // as trajopt imposes a pose term at a timestep (github.com/joschu/
    // trajopt, `src/trajopt/problem_description.cpp`; Schulman et al. 2014,
    // section VII-B).
    const own: number[] = [...(span.knots ?? [])];
    for (const c of carries)
      if (c.span !== undefined) own.push(c.span.ready, c.span.relax);
    for (const t of own)
      if (
        t > span.start &&
        t < span.end &&
        !times.some((u: number): boolean => Math.abs(u - t) < 1e-9)
      )
        times.push(t);
    return times.sort((a: number, b: number): number => a - b);
  }

  // Where the trajectory ends as an arm's hold begins and its law gives the seed
  // of its own fit of the hold's first goal (`IPlanned.hold`), the arm there
  // is that fit, placed on the seed (swivel, branch and forearm twist the
  // law's): the arm the law shows from that instant, which the trajectory must
  // meet as a boundary condition, not solve afresh on the site alone.
  function prepareEnd({
    carry: c,
    goal,
    held,
    angles,
  }: IArm): (t: number) => IAutoMovieMotionHumanArmAngles.IAngles | undefined {
    const hold: IAutoMovieMotionHumanArmPlanned.IPlanned["hold"] = c.hold;
    if (hold === undefined) return (): undefined => undefined;
    const ready: number = (c.span ?? span).ready;
    const limb: "leftArm" | "rightArm" =
      c.side === "left" ? "leftArm" : "rightArm";
    const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
    const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
      body,
      limb,
    );
    const near: Parameters<ReturnType<typeof prepareFitHumanLimb>>[4] = {
      ...hold,
      tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
      prescribed: true,
    };
    return (
      t: number,
    ): IAutoMovieMotionHumanArmAngles.IAngles | undefined => {
      if (Math.abs(t - span.end) > 1e-9 || !held(t) || ready < t - 1e-9)
        return undefined;
      return angles(fit(at(t).pose, goal(t), sides, undefined, near).pose);
    };
  }

  // The site where an arm's goal puts it at an instant, on the hold.
  function prepareLocated(
    arm: IArm,
  ): (t: number) => IHumanArmTrajectoryModelSite | undefined {
    const { carry: c, goal, held, site }: IArm = arm;
    const on: IAutoMovieMotionHumanArmPlanned.IPlanned["on"] = c.on;
    const rider: number =
      on === undefined
        ? -1
        : arms.findIndex(
            (o: IArm): boolean => o !== arm && on.startsWith(o.carry.side),
          );
    const lead: IArm | undefined = arms[rider];
    if (on === undefined || lead === undefined)
      return (t: number): IHumanArmTrajectoryModelSite | undefined =>
        held(t) ? site(at(t).pose, goal(t)) : undefined;
    const riding: ReturnType<typeof prepareHumanArmRideRiding> =
      prepareHumanArmRideRiding(body, lead.carry.side, on);
    // A grip on an object both hands hold rides the lead hand's own site, the
    // hand as the plan puts it there: a closed chain through the plan, not
    // the hand as posed when it is read.
    const gripped: boolean = c.grasp !== undefined && on.endsWith("Hand");
    return (t: number): IHumanArmTrajectoryModelSite | undefined => {
      if (!held(t)) return undefined;
      const pose: IAutoMoviePose = at(t).pose;
      const own: IHumanArmTrajectoryModelSite = site(pose, goal(t));
      if (gripped) {
        const taken: IHumanArmTrajectoryModelSite = lead.site(
          pose,
          lead.goal(t),
        );
        if (taken.rotation !== undefined)
          return {
            ...own,
            on: { ...humanArmRideGripped(taken, own), arm: rider },
          };
      }
      return {
        ...own,
        on: { ...riding(pose, own.point, own.rotation), arm: rider },
      };
    };
  }
  const placed: readonly IPlaced[] = arms.map(
    (arm: IArm): IPlaced => ({
      carry: arm.carry,
      end: prepareEnd(arm),
      located: prepareLocated(arm),
    }),
  );
  const material: Pick<IHumanArmTrajectoryProblem, "material"> = carries.some(
    (arm) => arm.on !== undefined,
  )
    ? { material: { at: base, bones: carries.map((arm) => arm.on) } }
    : {};
  const weight: IHumanArmTrajectoryProblem["ratio"] = carries[0]!.weight;
  return {
    waypoints,
    problem: (
      times: readonly number[],
      guesses?: readonly IAutoMovieMotionHumanArmAngles.IAngles[],
    ): IHumanArmTrajectoryProblem => ({
      body,
      times,
      ...material,
      ratio: weight,
      arms: placed.map(
        (
          { carry: c, end, located }: IPlaced,
          a: number,
        ): IHumanArmTrajectoryArm => {
          const last: IAutoMovieMotionHumanArmAngles.IAngles | undefined =
            times.length < 2 ? undefined : end(times[times.length - 1]!);
          return {
            side: c.side,
            rest: c.rest,
            ...(c.back === undefined ? {} : { back: c.back }),
            ...(last === undefined ? {} : { end: last }),
            ...(c.rests === undefined ? {} : { rests: c.rests }),
            ...(c.grasp === undefined ? {} : { grasp: c.grasp }),
            ...(c.held === undefined ? {} : { held: c.held }),
            sites: times.map((t: number) => located(t)),
            ...(guesses === undefined ? {} : { guess: guesses[a]! }),
          };
        },
      ),
      bases: times.map((t: number) => base(t)),
    }),
  };
}

/**
 * An interval cut into pieces, each piece's start.
 */
function cut(start: number, end: number, pieces: number): number[] {
  const times: number[] = [];
  for (let i: number = 0; i < pieces; ++i)
    times.push(start + ((end - start) * i) / pieces);
  return times;
}

/**
 * One planned arm's readers.
 */
interface IArm {
  /**
   * The arm.
   */
  carry: IAutoMovieMotionHumanArmPlanned.IPlanned;

  /**
   * Its goal.
   */
  goal: (t: number) => IAutoMovieHumanLimbGoal;

  /**
   * Whether it holds.
   */
  held: (t: number) => boolean;

  /**
   * Its goal's site.
   */
  site: ReturnType<typeof prepareHumanArmObservationSite>;

  /**
   * Its angles in a pose.
   */
  angles: ReturnType<typeof prepareHumanArmAnglesAngles>;
}

/**
 * One arm as the problem places it.
 */
interface IPlaced {
  /**
   * The arm.
   */
  carry: IAutoMovieMotionHumanArmPlanned.IPlanned;

  /**
   * Its angles where the trajectory ends on its hold's first goal.
   */
  end: (t: number) => IAutoMovieMotionHumanArmAngles.IAngles | undefined;

  /**
   * Its site, on its hold.
   */
  located: (t: number) => IHumanArmTrajectoryModelSite | undefined;
}

/**
 * The spacing of the trajectory's waypoints, seconds at most: the frame grid
 * (`AutoMovieMotionHumanArmTrajectory.STEP`).
 */
const STEP: number = HUMAN_ARM_PLANNED_STEP;
/**
 * The intervals a reach or a return is first cut into at most, by its arc:
 * TrajOpt plans an arm's whole path on eleven timesteps, ten intervals
 * (Schulman et al. 2013, section VI); the solve adds knots where the played
 * trajectory's frame-grid reading asks (`HumanArmTrajectoryAdmission`).
 */
const TRANSPORT: number = 10;
