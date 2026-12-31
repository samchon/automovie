import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import { normalsOf } from "../mesh-building/normalsOf";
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
 * @param tolerance Positive metres by which the flat faces of a lip may miss its round, and by
 *   which two drawn cloths may miss their distance.
 * @returns The faces and flat coordinates of each surface, and a function that takes the
 *   solved points of each cloth, three coordinates each, and returns the positions of the
 *   vertices of each surface. `shade` takes those positions and returns the unit normals: one
 *   at a point that several pieces share, so that a seam is drawn as one surface.
 * @throws RangeError when a cloth with a free edge has no positive tolerance.
 */
export function finishGarments(
  layers: readonly { readonly topology: IAutoMovieGarmentTopology; readonly thickness: number }[],
  levels: number,
  tolerance: number,
): {
  surfaces: (Pick<IAutoMovieGarmentTopology, "particles" | "sites"> & {
    indices: number[];
    uvs: number[];
  })[];
  place: (solved: readonly ArrayLike<number>[]) => Float64Array[];
  shade: (placed: readonly ArrayLike<number>[]) => number[][];
} {
  const drawings: IGarmentDrawing[] = layers.map(({ topology }) =>
    prepareGarmentDrawing(topology, levels),
  );
  const lips: ReturnType<typeof prepareGarmentLips>[] = layers.map(
    ({ thickness }, i) => prepareGarmentLips(drawings[i]!, thickness, tolerance),
  );
  const part: ReturnType<typeof partGarmentDrawings> | undefined =
    drawings.some(({ surface, solved }) => surface.count > solved)
      ? partGarmentDrawings(
          layers.map(({ thickness }, i) => ({ ...drawings[i]!, thickness })),
          tolerance,
        )
      : undefined;
  const seams: number[][][] = lips.map(({ particles }) => {
    const copies: Map<number, number[]> = new Map();
    for (const [vertex, point] of particles.entries()) {
      const list: number[] | undefined = copies.get(point);
      if (list) list.push(vertex);
      else copies.set(point, [vertex]);
    }
    return [...copies.values()].filter(({ length }) => length > 1);
  });

  return {
    surfaces: lips.map(({ indices, uvs, particles }, i) => {
      const { sites } = drawings[i]!.surface;
      return { indices, uvs, particles, ...(sites && { sites }) };
    }),
    place: (solved) => {
      const placed: { flat: Float64Array; bent: Float64Array }[] = drawings.map(
        ({ place }, i) => place(solved[i]!),
      );
      part?.(placed);
      return lips.map(({ place }, i) => place(placed[i]!.bent));
    },
    shade: (placed) =>
      placed.map((positions, i) =>
        normalsOf(positions, lips[i]!.indices, seams[i]!),
      ),
  };
}
