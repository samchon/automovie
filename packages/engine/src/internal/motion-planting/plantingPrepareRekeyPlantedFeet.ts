import type {
  IAutoMovieKeyframe,
  IAutoMovieMotionSample,
} from "@automovie/interface";

import type { AutoMovieEngineMotionPlanting } from "../../motion/AutoMovieEngineMotionPlanting";
import { preparePlantedJoints } from "./preparePlantedJoints";

/**
 * Prepare a rig's re-keying, which emits one corrected keyframe per admitted parallel time/pose/target sample
 * using the same unchanged skeleton topology as stance detection. Only targeted
 * leg chains are fitted; roots, expressions and other joints persist, while the
 * prior corrected pose ranks equally accurate bend choices.
 */
export function plantingPrepareRekeyPlantedFeet(
  props: Omit<AutoMovieEngineMotionPlanting.IRekeyPlantedFeetProps, "times" | "poses" | "targets">,
): (
  samples: Pick<AutoMovieEngineMotionPlanting.IRekeyPlantedFeetProps, "times" | "poses" | "targets">,
) => IAutoMovieKeyframe[] {
  const plantedJoints: ReturnType<typeof preparePlantedJoints> =
    preparePlantedJoints(
      props.skeleton,
      props.legs,
      props.topology,
      props.jointAxes,
      props.restFrames,
      props.poseResolution,
    );
  return ({
    times,
    poses,
    targets,
  }: Pick<
    AutoMovieEngineMotionPlanting.IRekeyPlantedFeetProps,
    "times" | "poses" | "targets"
  >): IAutoMovieKeyframe[] => {
    const keyframes: IAutoMovieKeyframe[] = [];
    for (const [index, time] of times.entries()) {
      const sampled: IAutoMovieMotionSample = poses[index]!;
      keyframes.push({
        time,
        pose: {
          skeleton: sampled.pose.skeleton,
          root: sampled.pose.root,
          // The prior corrected pose is the keyframe's before this one.
          joints: plantedJoints(
            sampled.pose,
            targets[index]!,
            keyframes[index - 1]?.pose,
          ),
        },
        expression: sampled.expression,
        easing: "linear",
        bezier: null,
      });
    }
    return keyframes;
  };
}
