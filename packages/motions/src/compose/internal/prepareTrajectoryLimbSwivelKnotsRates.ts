import type {
  AutoMovieHumanLimb,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { IHumanMinimumJerkSplineDerivatives } from "../../internal/posture-curves/IHumanMinimumJerkSplineDerivatives";
import { humanMinimumJerkSplineDerivatives } from "../../posture/internal/humanMinimumJerkSplineDerivatives";
import type { ITrajectoryLimbSwivelKnotsRate } from "./ITrajectoryLimbSwivelKnotsRate";
import type { ITrajectoryLimbSwivelKnotsSwivelKnot } from "./ITrajectoryLimbSwivelKnotsSwivelKnot";
import type { TrajectoryLimbSwivelKnotsRates } from "./TrajectoryLimbSwivelKnotsRates";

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
export function prepareTrajectoryLimbSwivelKnotsRates(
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
