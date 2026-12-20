import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
} from "@automovie/interface";

import type { IJointRecord } from "./IJointRecord";

/*
 * Prepare one bone's records.
 */
export function prepareRecord(bone: AutoMovieHumanoidBone): IJointRecord {
  return (
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
    input: IAutoMovieJointPose | undefined,
  ): IAutoMovieJointPose =>
    input !== undefined &&
    Object.is(input.flexion, flexion) &&
    Object.is(input.abduction, abduction) &&
    Object.is(input.twist, twist)
      ? input
      : { bone, flexion, abduction, twist };
}
