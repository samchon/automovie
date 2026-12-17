import type { IBuildingLeaf } from "./IBuildingLeaf";

/**
 * What a building's record calls a part of what fills an opening.
 *
 * A door's only leaf has the opening's own name, as `addBuildingOpening` of
 * automovie `aae68a6b2c` (`building-construction`) named it.
 *
 * @param opening The opening, as `<level>/<id>`.
 * @param leaves Everything that moves in it.
 * @param joint The joint that moves the part, or `null` for the frame.
 */
export function nameBuildingPart(
  opening: string,
  leaves: readonly IBuildingLeaf[],
  joint: string | null,
): string {
  if (joint === null) return `${opening}/frame`;
  return leaves.length === 1 ? opening : `${opening}/${joint}`;
}
