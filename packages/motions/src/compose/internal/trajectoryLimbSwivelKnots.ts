import { AutoMovieEngineSwivelArcs } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieSwivelArcs,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { ITrajectoryLimbSwivelKnotsSwivelKnot } from "./ITrajectoryLimbSwivelKnotsSwivelKnot";
import type { ITrajectoryLimbSwivelKnotsRate } from "./ITrajectoryLimbSwivelKnotsRate";
import type { TrajectoryLimbSwivelKnotsRates } from "./TrajectoryLimbSwivelKnotsRates";
import type { IHumanMinimumJerkSplineDerivatives } from "../../posture/internal/IHumanMinimumJerkSplineDerivatives";
import { prepareHumanMinimumJerkSplineQuintic } from "../../posture/internal/prepareHumanMinimumJerkSplineQuintic";
import { humanMinimumJerkSplineDerivatives } from "../../posture/internal/humanMinimumJerkSplineDerivatives";

/*
 * The knots of a swivel trajectory (`trajectoryLimbSwivels.swivels`): the limbs'
 * swivels and branches fitted at its seconds and the seeds a second between two
 * knots takes.
 */

/*
 * Each knot's limb rates on the minimum-jerk path through the knots (Flash
 * and Hogan 1985, J Neurosci 5:1688, `HumanMinimumJerkSpline`): for each
 * limb, every run of consecutive knots that fit it on one branch is one path,
 * a quintic between each two knots whose position, velocity and acceleration
 * (and jerk and snap) carry across each interior knot, at rest at the run's
 * two ends, the model's boundary conditions. The swivel is unwrapped along
 * the run, each step its shortest turn; the forearm's twist is a second
 * coordinate of a run whose every knot gives one. Prepared once over all the
 * knots.
 * Parameter knots: The knots, in order.
 * Parameter limbs: The traced limbs.
 * Returns: Each knot's rates, in the knots' order.
 */
export function trajectoryLimbSwivelKnotsRates(
  knots: readonly ITrajectoryLimbSwivelKnotsSwivelKnot[],
  limbs: readonly AutoMovieHumanLimb[],
): TrajectoryLimbSwivelKnotsRates[] {
  const leftArm: readonly Rate[] = limbs.includes("leftArm")
    ? rates(knots, ({ seeds }) => seeds.leftArm)
    : [];
  const rightArm: readonly Rate[] = limbs.includes("rightArm")
    ? rates(knots, ({ seeds }) => seeds.rightArm)
    : [];
  const leftLeg: readonly Rate[] = limbs.includes("leftLeg")
    ? rates(knots, ({ seeds }) => seeds.leftLeg)
    : [];
  const rightLeg: readonly Rate[] = limbs.includes("rightLeg")
    ? rates(knots, ({ seeds }) => seeds.rightLeg)
    : [];
  return knots.map(
    (
      _: ITrajectoryLimbSwivelKnotsSwivelKnot,
      k: number,
    ): TrajectoryLimbSwivelKnotsRates => ({
      ...(leftArm[k] === undefined ? {} : { leftArm: leftArm[k] }),
      ...(rightArm[k] === undefined ? {} : { rightArm: rightArm[k] }),
      ...(leftLeg[k] === undefined ? {} : { leftLeg: leftLeg[k] }),
      ...(rightLeg[k] === undefined ? {} : { rightLeg: rightLeg[k] }),
    }),
  );
}

/*
 * One limb's rates at each knot, none where no run holds it.
 */
function rates(
  knots: readonly ITrajectoryLimbSwivelKnotsSwivelKnot[],
  seedOf: (
    knot: ITrajectoryLimbSwivelKnotsSwivelKnot,
  ) => IAutoMovieSwivelSeed | undefined,
): Rate[] {
  const out: Rate[] = [];
  while (out.length < knots.length) {
    const first: ITrajectoryLimbSwivelKnotsSwivelKnot = knots[out.length]!;
    const start: IAutoMovieSwivelSeed | undefined = seedOf(first);
    if (start === undefined) {
      out.push(undefined);
      continue;
    }
    // The run: this knot and those after it that fit the limb on its branch.
    const times: number[] = [first.time];
    const run: IAutoMovieSwivelSeed[] = [start];
    for (let i: number = out.length + 1; i < knots.length; ++i) {
      const knot: ITrajectoryLimbSwivelKnotsSwivelKnot = knots[i]!;
      const seed: IAutoMovieSwivelSeed | undefined = seedOf(knot);
      if (seed === undefined || seed.branch !== start.branch) break;
      times.push(knot.time);
      run.push(seed);
    }
    const twisted: boolean = run.every(
      ({ twist }: IAutoMovieSwivelSeed): boolean => twist !== undefined,
    );
    const values: number[][] = [];
    for (const seed of run) {
      const before: number[] | undefined = values.at(-1);
      const turn: number = before === undefined ? 0 : seed.swivel - before[0]!;
      const swivel: number =
        before === undefined
          ? seed.swivel
          : before[0]! + turn - 360 * Math.round(turn / 360);
      values.push(twisted ? [swivel, seed.twist!] : [swivel]);
    }
    const derived: readonly IHumanMinimumJerkSplineDerivatives[] =
      humanMinimumJerkSplineDerivatives(times, values);
    out.push(
      ...values.map(
        (value: number[], i: number): ITrajectoryLimbSwivelKnotsRate => ({
          values: value,
          velocities: derived[i]!.velocity,
          accelerations: derived[i]!.acceleration,
        }),
      ),
    );
  }
  return out;
}

/*
 * A limb's rates at a knot, none where no run holds it.
 */
type Rate = ITrajectoryLimbSwivelKnotsRate | undefined;

/*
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
    b.seeds.leftArm,
    from.leftArm,
    to.leftArm,
    h,
    a.held?.includes("leftArm") === false,
  );
  const rightArm: Seeding | undefined = prepareLimb(
    a.seeds.rightArm,
    b.seeds.rightArm,
    from.rightArm,
    to.rightArm,
    h,
    a.held?.includes("rightArm") === false,
  );
  const leftLeg: Seeding | undefined = prepareLimb(
    a.seeds.leftLeg,
    b.seeds.leftLeg,
    from.leftLeg,
    to.leftLeg,
    h,
    a.held?.includes("leftLeg") === false,
  );
  const rightLeg: Seeding | undefined = prepareLimb(
    a.seeds.rightLeg,
    b.seeds.rightLeg,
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

/*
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

/*
 * A limb's seed at a ratio of an interval.
 */
type Seeding = (u: number) => IAutoMovieSwivelSeed;

/*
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
