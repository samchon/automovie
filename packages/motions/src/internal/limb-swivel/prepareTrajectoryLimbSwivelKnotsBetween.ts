import { AutoMovieEngineSwivelArcs } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieSwivelArcs,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { prepareHumanMinimumJerkSplineQuintic } from "../posture-curves/prepareHumanMinimumJerkSplineQuintic";
import type { ITrajectoryLimbSwivelKnotsRate } from "./ITrajectoryLimbSwivelKnotsRate";
import type { ITrajectoryLimbSwivelKnotsSwivelKnot } from "./ITrajectoryLimbSwivelKnotsSwivelKnot";
import type { TrajectoryLimbSwivelKnotsRates } from "./TrajectoryLimbSwivelKnotsRates";

/**
 * The seeds a second between two knots takes: each limb both knots fit on one
 * branch on the minimum-jerk path through its run (`rates`), the quintic
 * Hermite of the two knots' values, velocities and accelerations
 * (`humanMinimumJerkSplineQuintic`), so the trajectory's value, velocity and
 * acceleration at a knot equal its limits from either side; a limb whose
 * branch changes or whose goal ends inside the interval at the earlier knot's
 * seed; and a limb whose goal begins inside it (the plan writes it none at
 * the earlier knot) at the later knot's, the arm its goal starts from there.
 * At the later knot the fitted seeds are exact, including a limb's absence.
 * Parameter a: The earlier knot.
 * Parameter b: The later knot.
 * Parameter from: The earlier knot's rates.
 * Parameter to: The later knot's rates.
 * Returns: Each limb's seed at a second from the plan's start.
 */
export function prepareTrajectoryLimbSwivelKnotsBetween(
  a: ITrajectoryLimbSwivelKnotsSwivelKnot,
  b: ITrajectoryLimbSwivelKnotsSwivelKnot,
  from: TrajectoryLimbSwivelKnotsRates,
  to: TrajectoryLimbSwivelKnotsRates,
): (
  t: number,
) => Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>> {
  const start: number = a.time;
  const end: number = b.time;
  const h: number = end - start;
  const seeds: ITrajectoryLimbSwivelKnotsSwivelKnot["seeds"] = b.seeds;
  const leftArm: Seeding | undefined = prepareLimb(
    a.seeds.leftArm,
    b.jump === "leftArm" ? undefined : b.seeds.leftArm,
    from.leftArm,
    to.leftArm,
    h,
    a.held?.includes("leftArm") === false,
  );
  const rightArm: Seeding | undefined = prepareLimb(
    a.seeds.rightArm,
    b.jump === "rightArm" ? undefined : b.seeds.rightArm,
    from.rightArm,
    to.rightArm,
    h,
    a.held?.includes("rightArm") === false,
  );
  const leftLeg: Seeding | undefined = prepareLimb(
    a.seeds.leftLeg,
    b.jump === "leftLeg" ? undefined : b.seeds.leftLeg,
    from.leftLeg,
    to.leftLeg,
    h,
    a.held?.includes("leftLeg") === false,
  );
  const rightLeg: Seeding | undefined = prepareLimb(
    a.seeds.rightLeg,
    b.jump === "rightLeg" ? undefined : b.seeds.rightLeg,
    from.rightLeg,
    to.rightLeg,
    h,
    a.held?.includes("rightLeg") === false,
  );
  return (
    t: number,
  ): Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>> => {
    if (t >= end) return seeds;
    const u: number = h > 0 ? Math.min(1, Math.max(0, (t - start) / h)) : 0;
    return {
      ...(leftArm === undefined ? {} : { leftArm: leftArm(u) }),
      ...(rightArm === undefined ? {} : { rightArm: rightArm(u) }),
      ...(leftLeg === undefined ? {} : { leftLeg: leftLeg(u) }),
      ...(rightLeg === undefined ? {} : { rightLeg: rightLeg(u) }),
    };
  };
}

/**
 * One limb's seed over an interval, none where it has none: a limb whose goal
 * begins inside the interval takes the later knot's placement.
 */
function prepareLimb(
  seed: IAutoMovieSwivelSeed | undefined,
  next: IAutoMovieSwivelSeed | undefined,
  p: ITrajectoryLimbSwivelKnotsRate | undefined,
  q: ITrajectoryLimbSwivelKnotsRate | undefined,
  h: number,
  begins: boolean,
): Seeding | undefined {
  if (seed === undefined)
    return next !== undefined && begins
      ? (): IAutoMovieSwivelSeed => next
      : undefined;
  return next === undefined ||
    next.branch !== seed.branch ||
    p === undefined ||
    q === undefined
    ? (): IAutoMovieSwivelSeed => seed
    : prepareSeed(seed, next, p, q, h);
}

/**
 * A limb's seed at a ratio of an interval.
 */
type Seeding = (u: number) => IAutoMovieSwivelSeed;

/**
 * A limb's seed between two knots that fit it on one branch.
 */
function prepareSeed(
  seed: IAutoMovieSwivelSeed,
  next: IAutoMovieSwivelSeed,
  p: ITrajectoryLimbSwivelKnotsRate,
  q: ITrajectoryLimbSwivelKnotsRate,
  h: number,
): (u: number) => IAutoMovieSwivelSeed {
  const path: (u: number) => number[] = prepareHumanMinimumJerkSplineQuintic(
    p.values,
    q.values,
    p.velocities,
    q.velocities,
    p.accelerations,
    q.accelerations,
    h,
  );
  const earlier: IAutoMovieSwivelArcs.IArc | undefined = seed.feasible;
  const later: IAutoMovieSwivelArcs.IArc | undefined = next.feasible;
  const holdsEarlier: ReturnType<typeof AutoMovieEngineSwivelArcs.prepareHolding> | undefined =
    earlier === undefined
      ? undefined
      : AutoMovieEngineSwivelArcs.prepareHolding([earlier]);
  const holdsLater: ReturnType<typeof AutoMovieEngineSwivelArcs.prepareHolding> | undefined =
    later === undefined
      ? undefined
      : AutoMovieEngineSwivelArcs.prepareHolding([later]);
  return (u: number): IAutoMovieSwivelSeed => {
    const at: number[] = path(u);
    // When both proximal intervals contain the interpolated swivel, carry
    // the earlier interval in that swivel's turn.
    const feasible: IAutoMovieSwivelArcs.IArc | null =
      holdsEarlier !== undefined &&
      holdsLater !== undefined &&
      holdsLater(at[0]!) !== null
        ? holdsEarlier(at[0]!)
        : null;
    return {
      swivel: at[0]!,
      branch: seed.branch,
      ...(at.length > 1 ? { twist: at[1]! } : {}),
      ...(feasible === null ? {} : { feasible }),
    };
  };
}
