import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * A leg's bones in thigh, shank, foot, toes order, a thigh's or a shank's with
 * the child joint whose line its capsule lies on.
 */
export interface IPrepareWalkLegCapsulesBones {
  bone: AutoMovieHumanoidBone;
  index: number;
  child: number | undefined;
}
