import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { BONE_INDEX } from "../../internal/skeleton-bones/BONE_INDEX";

/**
 * The fixed index of each humanoid bone.
 *
 * Data of a pose's bones, joints or rates is an array read by this index, with
 * undefined at the bones the data does not have.
 */
export const AutoMovieGeometryBoneIndex: Readonly<
  Record<AutoMovieHumanoidBone, number>
> = BONE_INDEX;
