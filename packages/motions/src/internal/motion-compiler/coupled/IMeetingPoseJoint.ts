import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** A joint of one role, by its place among the roles. */
export interface IMeetingPoseJoint {
  readonly role: number;
  readonly bone: AutoMovieHumanoidBone;
}
