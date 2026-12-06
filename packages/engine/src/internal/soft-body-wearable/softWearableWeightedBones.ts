import type {
  AutoMovieHumanoidBone,
  IAutoMovieSoftSkin,
} from "@automovie/interface";

import {
  AutoMovieEngineBoneIndex,
} from "../../kinematics/AutoMovieEngineBoneIndex";
import {
  AutoMovieEngineBoneNames,
} from "../../kinematics/AutoMovieEngineBoneNames";

/**
 * The bones the skin weights name, in the order they first appear.
 */
export function softWearableWeightedBones(
  particles: readonly IAutoMovieSoftSkin.IParticle[],
): AutoMovieHumanoidBone[] {
  const bones: AutoMovieHumanoidBone[] = [];
  // Whether each bone has appeared, by bone index.
  const named: Uint8Array<ArrayBuffer> = new Uint8Array(
    AutoMovieEngineBoneNames.length,
  );
  for (const { weights } of particles)
    for (const { bone } of weights) {
      const place: number = AutoMovieEngineBoneIndex[bone];
      if (named[place] === 1) continue;
      named[place] = 1;
      bones.push(bone);
    }
  return bones;
}
