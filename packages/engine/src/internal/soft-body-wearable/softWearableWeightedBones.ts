import type {
  AutoMovieHumanoidBone,
  IAutoMovieSoftSkin,
} from "@automovie/interface";

import { BONE_COUNT } from "../skeleton-bones/BONE_COUNT";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";

/**
 * The bones the skin weights name, in the order they first appear.
 */
export function softWearableWeightedBones(
  particles: readonly IAutoMovieSoftSkin.IParticle[],
): AutoMovieHumanoidBone[] {
  const bones: AutoMovieHumanoidBone[] = [];
  // Whether each bone has appeared, by bone index.
  const named: Uint8Array<ArrayBuffer> = new Uint8Array(
    BONE_COUNT,
  );
  for (const { weights } of particles)
    for (const { bone } of weights) {
      const place: number = BONE_INDEX[bone];
      if (named[place] === 1) continue;
      named[place] = 1;
      bones.push(bone);
    }
  return bones;
}
