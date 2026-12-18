import type {
  IAutoMovieSamplePhysicalRecoveryGoal,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import type {
  AutoMovieCoreStepPlanner,
} from "../../physics/solver/AutoMovieCoreStepPlanner";
import { prepareStepPlannerSwing } from "../step-planner/prepareStepPlannerSwing";
import { smootherstepAcceleration } from "../unit-step/smootherstepAcceleration";
import { smootherstepRate } from "../unit-step/smootherstepRate";

export function prepareSamplePhysicalRecoveryGoal(
  fixed: Pick<
    IAutoMovieSamplePhysicalRecoveryGoal.IInput,
    "swing" | "height"
  >,
): (
  input: Pick<
    IAutoMovieSamplePhysicalRecoveryGoal.IInput,
    "point" | "velocity" | "time"
  >,
) => IAutoMovieSamplePhysicalRecoveryGoal.IResult {
  /*
   * Sample the declared recovery trajectory and its derivative at one clock,
   * independently of native control or cache-frame ownership.
   */
  const { start, end, from, to }: IAutoMovieStepPlanner.IStep = fixed.swing;
  const { height } = fixed;
  const duration: number = end - start;
  const square: number = duration * duration;
  const spanX: number = to.point[0] - from.point[0];
  const spanZ: number = to.point[1] - from.point[1];
  const descent: number = (2 * height) / duration;
  const swing: ReturnType<typeof AutoMovieCoreStepPlanner.prepareSwing> =
    prepareStepPlannerSwing(from, to, height);
  return (
    input: Pick<
      IAutoMovieSamplePhysicalRecoveryGoal.IInput,
      "point" | "velocity" | "time"
    >,
  ): IAutoMovieSamplePhysicalRecoveryGoal.IResult => {
    const t: number = input.time;
    const ratio: number = Math.max(0, Math.min(1, (t - start) / duration));
    const placement: IAutoMovieStepPlanner.IPlacement = swing(ratio);
    const inside: boolean = ratio > 0 && ratio < 1;
    const rate: number = inside ? smootherstepRate(ratio) / duration : 0;
  // The clearance leaves and meets the baseline at rest, h 16 (p (1 - p))^2:
  // its speed vanishes at both ends and its height stays well clear through
  // the swing (Khadiv et al. 2017, Section III-C: strictly positive height),
  // peaking at h at mid-swing. Its acceleration peaks at
  // `AutoMovieCorePhysicalBalance.CLEARANCE` h / T^2 at lift-off and touchdown.
    const u: number = ratio * (1 - ratio);
    const clearance: number = height * 16 * u * u;
    const lift: number = inside
      ? (height * 32 * u * (1 - 2 * ratio)) / duration
      : 0;
    const bend: number = inside
      ? (height * 32 * ((1 - 2 * ratio) ** 2 - 2 * u)) / square
      : 0;
  // The quintic's second derivative over T^2: the swing's horizontal
  // acceleration, fed forward by its tracking.
    const curve: number = inside
      ? smootherstepAcceleration(ratio) / square
      : 0;
  // Past the swing's end the foot keeps descending, at the clearance's mean
  // speed over its half, 2 h / T, until it strikes the floor (Yin, Loken and
  // van de Panne 2007, Section 3.1).
    const late: number = Math.max(0, t - end);
    return {
      point: {
        x: placement.point[0],
        y: input.point.y + clearance - descent * late,
        z: placement.point[1],
      },
      velocity: {
        x: spanX * rate,
        y: input.velocity.y + (inside ? lift : late > 0 ? -descent : 0),
        z: spanZ * rate,
      },
      acceleration: {
        x: spanX * curve,
        y: bend,
        z: spanZ * curve,
      },
    };
  };
}
