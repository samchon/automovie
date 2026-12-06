import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Canonical slot order is shared by the demand closure and output projection. */
export function canonicalBoneSlots(bones: readonly AutoMovieHumanoidBone[]): number[] {
  const occupied: boolean[] = [];
  for (const bone of bones) occupied[AutoMovieEngineBoneIndex[bone]] = true;
  return occupied.flatMap((_, index): number[] => [index]);
}
