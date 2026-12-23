import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { IGarmentDrawing } from "./IGarmentDrawing";
import { partGarmentDrawings } from "./partGarmentDrawings";
import { prepareGarmentDrawing } from "./prepareGarmentDrawing";
import { prepareGarmentLips } from "./prepareGarmentLips";

/**
 * Prepare the visible surfaces of cloths that are worn together from their solved points.
 *
 * Every face is divided `levels` times along the curve of its cloth, the cloths are kept
 * clear of each other and of themselves, and every free edge gets a round lip. The surfaces
 * are for a picture. Contacts, strains and coverage stay those of the solved cloth.
 *
 * @param layers The cloths, each with the metres of its thickness.
 * @param tolerance Metres by which the flat faces of a lip may miss its round, and by which
 *   two drawn cloths may miss their distance.
 * @returns The faces and flat coordinates of each surface, and a function that takes the
 *   solved points of each cloth, three coordinates each, and returns the positions of the
 *   vertices of each surface.
 */
export function finishGarments(
  layers: readonly { readonly topology: IAutoMovieGarmentTopology; readonly thickness: number }[],
  levels: number,
  tolerance: number,
): {
  surfaces: { indices: number[]; uvs: number[] }[];
  place: (solved: readonly ArrayLike<number>[]) => Float64Array[];
} {
  const drawings: IGarmentDrawing[] = layers.map(({ topology }) => prepareGarmentDrawing(topology, levels));
  const lips: ReturnType<typeof prepareGarmentLips>[] = layers.map(({ thickness }, i) =>
    prepareGarmentLips(drawings[i]!, thickness, tolerance));
  const part: ReturnType<typeof partGarmentDrawings> =
    partGarmentDrawings(layers.map(({ thickness }, i) => ({ ...drawings[i]!, thickness })), tolerance);

  return { surfaces: lips.map(({ indices, uvs }) => ({ indices, uvs })), place: (solved) => {
    const placed: { flat: Float64Array; bent: Float64Array }[] = drawings.map(({ place }, i) => place(solved[i]!));
    part(placed);
    return lips.map(({ place }, i) => place(placed[i]!.bent));
  } };
}