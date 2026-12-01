import {
  AutoMovieHumanoidBone,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";
import type {
  AutoMovieEasing,
  IAutoMovieExpression,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
} from "@automovie/interface";

export function seedRestArticulation(
  motion: IAutoMovieMotion,
  restPose: IAutoMoviePose,
): IAutoMovieMotion {
  return {
    ...motion,
    keyframes: motion.keyframes.map(
      (
        keyframe: IAutoMovieKeyframe,
      ): {
        pose: {
          joints: IAutoMovieJointPose[];
          skeleton: string;
          root: IAutoMovieTransform | null;
        };
        time: number;
        expression: IAutoMovieExpression | null;
        easing: AutoMovieEasing;
        bezier: [number, number, number, number] | null;
      } => {
        const driven: Set<AutoMovieHumanoidBone> = new Set(
          keyframe.pose.joints.map(
            (joint: IAutoMovieJointPose): AutoMovieHumanoidBone => joint.bone,
          ),
        );
        return {
          ...keyframe,
          pose: {
            ...keyframe.pose,
            joints: [
              ...keyframe.pose.joints,
              ...restPose.joints
                .filter(
                  (joint: IAutoMovieJointPose): boolean =>
                    driven.has(joint.bone) === false,
                )
                .map(
                  (
                    joint: IAutoMovieJointPose,
                  ): {
                    bone: AutoMovieHumanoidBone;
                    flexion: number | null;
                    abduction: number | null;
                    twist: number | null;
                  } => ({ ...joint }),
                ),
            ],
          },
        };
      },
    ),
  };
}
