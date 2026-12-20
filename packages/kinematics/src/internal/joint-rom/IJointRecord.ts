import type { IAutoMovieJointPose } from "@automovie/interface";

/*
 * The input record where the projected angles are its own, else a fresh record
 * of them.
 */
export type IJointRecord = (
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
  input: IAutoMovieJointPose | undefined,
) => IAutoMovieJointPose;
