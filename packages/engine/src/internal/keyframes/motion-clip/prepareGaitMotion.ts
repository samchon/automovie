import type {
  IAutoMovieGait,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";

import { addPositiveModulo } from "../../scalar-arithmetic/scalarArithmetic/addPositiveModulo";
import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { assertUniqueGaitAxes } from "./assertUniqueGaitAxes";
import { prepareGaitJoints } from "./prepareGaitJoints";
import { prepareGaitRoot } from "./prepareGaitRoot";
import { prepareKey } from "./prepareKey";

/**
 * Prepare the bake of one declarative gait cycle into samples+1 evenly timed
 * clinical poses, including a closing copy of cycle phase, by the clip's id
 * and the seconds into the cycle it starts at. gaitCycle records the wrapped
 * seed, and rig-specific ROM validation remains the consumer's responsibility.
 */
export function prepareGaitMotion(
  skeleton: string,
  gait: IAutoMovieGait,
  samples: number,
): (id: string, phase?: number) => IAutoMovieMotion {
  const { period, limbs }: IAutoMovieGait = gait;
  if (samples < 1) throw new Error("gait samples must be a positive integer");
  if (period <= 0) throw new Error("gait period must be positive");
  assertUniqueGaitAxes(limbs);
  const root: (t: number) => IAutoMovieTransform | null =
    prepareGaitRoot(gait);
  const joints: (t: number) => IAutoMovieJointPose[] = prepareGaitJoints(
    limbs,
    period,
  );
  const key: (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe =
    prepareKey("linear");
  return (id: string, phase: number = 0): IAutoMovieMotion => {
    const phaseAt: number = positiveModulo(phase, period);
    const keyframes: IAutoMovieKeyframe[] = [];
    for (let i: number = 0; i <= samples; ++i) {
      const time: number = (i / samples) * period;
      const cycle: number = addPositiveModulo(phaseAt, time, period);
      keyframes.push(
        key(time, { skeleton, root: root(cycle), joints: joints(cycle) }),
      );
    }
    return {
      id,
      skeleton,
      duration: period,
      loop: "repeat",
      keyframes,
      // The bake IS one cycle; a phase-seeded bake starts mid-stride, so its
      // local t = 0 sits at `phase` within the cycle: phase(t) = (phase + t) %
      // period, and the NEXT beat's end-state records the true stride position.
      gaitCycle: { period, phaseAt },
    };
  };
}
