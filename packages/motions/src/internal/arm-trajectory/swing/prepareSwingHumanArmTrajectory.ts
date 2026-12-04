import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { HumanArmSwingAngles } from "../../../posture/internal/HumanArmSwingAngles";
import { humanArmSwingAbduction as abduction } from "../../../posture/internal/humanArmSwingAbduction";
import { humanArmSwingPrecision } from "./humanArmSwingPrecision";
import { prepareHumanArmSwing } from "../../../posture/internal/prepareHumanArmSwing";
import { prepareHumanSampledTrajectory } from "../../../posture/internal/prepareHumanSampledTrajectory";

/*
 * Sample the expensive search over a fixed ground phase. Playback uses the
 * sampled curve as a bracket hint and verifies the current shape's actual
 * clearance before relying on it.
 */
export function prepareSwingHumanArmTrajectory(
  body: IAutoMovieMotionHumanBody,
  start: number,
  end: number,
  posture: (t: number) => IAutoMovieMotionHumanPosture,
  sides: readonly AutoMovieHumanSide[],
): (t: number) => HumanArmSwingAngles {
  const swing: ReturnType<typeof prepareHumanArmSwing> = prepareHumanArmSwing(
    body,
    sides,
  );
  const read: (t: number) => number[] = prepareHumanSampledTrajectory({
    start,
    end,
    sample: (t: number): number[] => {
      const raw: IAutoMovieMotionHumanPosture = posture(t);
      const clear: IAutoMovieMotionHumanPosture = swing(raw);
      return [
        abduction(clear.joints.leftUpperArm) -
          abduction(raw.joints.leftUpperArm),
        abduction(clear.joints.rightUpperArm) -
          abduction(raw.joints.rightUpperArm),
      ];
    },
    tolerance: { kind: "absolute", absolute: humanArmSwingPrecision(body) },
    step: 1 / 30,
  });
  return (t: number): HumanArmSwingAngles => {
    const [left, right]: number[] = read(t);
    return { left: left!, right: right! };
  };
}
