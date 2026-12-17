import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** A bone's slot in the shared placement, appended when no slot holds it. */
export function slotOf(
  bones: AutoMovieHumanoidBone[],
  bone: AutoMovieHumanoidBone,
): number {
  const slot: number = bones.indexOf(bone);
  return slot === -1 ? bones.push(bone) - 1 : slot;
}
