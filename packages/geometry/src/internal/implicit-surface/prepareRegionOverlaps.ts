import type {
  IAutoMovieMeshContact,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IRegionPlacement } from "./IRegionPlacement";
import { measureRegionOverlap } from "./measureRegionOverlap";
import { prepareRegionPlacement } from "./prepareRegionPlacement";

/**
 * Prepare how far the fields of each contact pair reach into each other in a pose.
 *
 * The box of a field holds all of its support, so a pair without an overlap has no contact. This
 * samples no field and reads no vertex.
 *
 * @returns The reader. It writes the overlap of each pair in metres, in their order, 0 where they
 *   lie apart.
 */
export function prepareRegionOverlaps(
  { regions, carriers, pairs }: Pick<IAutoMovieMeshContact, "regions" | "carriers" | "pairs">,
  rest: readonly IAutoMovieResolvedBone[],
): (posed: readonly IAutoMovieResolvedBone[], overlaps: Float64Array) => void {
  const links: Map<string, number> = new Map();
  for (const [index, { bone }] of rest.entries())
    if (!links.has(bone)) links.set(bone, index);
  const used: readonly number[] = [...new Set(pairs.flat())];
  const { bounds, place }: IRegionPlacement = prepareRegionPlacement({
    regions,
    carriers: carriers.map((carrier) => links.get(carrier)!),
    restBones: rest,
  });
  return (posed, overlaps) => {
    for (const region of used) place(region, posed);
    for (const [index, [a, b]] of pairs.entries())
      overlaps[index] = Math.max(0, measureRegionOverlap(bounds, a, b));
  };
}
