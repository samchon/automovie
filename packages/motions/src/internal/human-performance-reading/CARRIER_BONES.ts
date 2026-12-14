import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Bones available on a carrier while its own dependent limb fit is still open. */
export const CARRIER_BONES: ReadonlySet<AutoMovieHumanoidBone> = new Set([
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
]);
