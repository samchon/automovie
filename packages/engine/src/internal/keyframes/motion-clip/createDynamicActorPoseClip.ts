import {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
  type IAutoMovieCreateDynamicActorPoseClip,
} from "@automovie/interface";
import { ascending } from "./ascending";
import { prepareKey } from "./prepareKey";

const BONE_TARGET_HZ: number = 24 as const;

function boneTargetTimes(
  duration: number,
  landmarks: readonly number[] = [],
): number[] {
  const count: number = Math.max(2, Math.ceil(duration * BONE_TARGET_HZ) + 1);
  return ascending([
    ...Array.from(
      { length: count },
      (_: unknown, index: number): number => (duration * index) / (count - 1),
    ),
    ...landmarks,
  ]);
}

/**
 * Bake a live pose callback at 24 Hz plus exact caller landmarks over a
 * positive second duration. Return null if any callback sample cannot
 * resolve; successful samples form a non-looping linear clinical-pose clip.
 */
export function createDynamicActorPoseClip(
  props: IAutoMovieCreateDynamicActorPoseClip.IProps,
): IAutoMovieMotion | null {
  const key: (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe =
    prepareKey("linear");
  const keyframes: IAutoMovieKeyframe[] = [];
  for (const time of boneTargetTimes(props.duration, props.landmarks)) {
    const pose: IAutoMoviePose | null = props.poseAt(time);
    if (pose === null) return null;
    keyframes.push(key(time, pose));
  }
  return {
    id: props.id,
    skeleton: props.skeleton,
    duration: props.duration,
    loop: "none",
    keyframes,
  };
}
