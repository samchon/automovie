import type { IAutoMovieMesh } from "@automovie/interface";

import type { ISkinReaches } from "./ISkinReaches";

/**
 * Say how far each vertex of a skin may be drawn from its solved place, metres.
 *
 * A vertex follows the folds of the regions and joints that carry it, and the
 * smallest of them decides, so that a lid beside a cheek is as exact as a lid
 * alone. A vertex that no fold moves gets the limit of the widest one.
 *
 * @param tolerance Metres that a fold may miss, by its lever.
 * @returns One limit for each vertex, all above zero.
 */
export function limitSkinMiss(
  { positions, skin, contact }: Pick<IAutoMovieMesh, "positions" | "skin" | "contact">,
  { regions, joints }: ISkinReaches,
  tolerance: (lever: number) => number,
): Float64Array {
  const widest: number = Math.max(0, ...regions, ...joints);
  const limits: Float64Array = new Float64Array(positions.length / 3).fill(
    tolerance(widest > 0 ? widest : Infinity),
  );
  const limit = (vertex: number, lever: number | undefined): void => {
    // Skin that lies on the axis of its link does not move with it.
    if (lever) limits[vertex] = Math.min(limits[vertex]!, tolerance(lever));
  };
  if (contact)
    for (
      let vertex: number = 0;
      vertex < contact.vertexRegions.length;
      ++vertex
    )
      limit(vertex, regions[contact.vertexRegions[vertex]!]);
  if (skin && joints.length > 0) {
    const { influences = 4, boneIndices, weights } = skin;
    for (let slot: number = 0; slot < weights.length; ++slot)
      if (weights[slot]! > 0)
        limit(Math.floor(slot / influences), joints[boneIndices[slot]!]);
  }
  return limits;
}
