import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelForm } from "./IModelForm";
import { PRISM_TETRAHEDRA } from "./PRISM_TETRAHEDRA";
import { convexCell } from "./convexCell";
import { flatSided } from "./flatSided";

/** The three side quads of a prism. */
const SIDES: readonly (readonly number[])[] = [
  [0, 1, 4, 3],
  [1, 2, 5, 4],
  [0, 2, 5, 3],
];

/**
 * The convex cells of a prism, the corners of one end before those of the other: one where
 * its sides are flat, else its tetrahedra. A cell without a volume is left out.
 *
 * When a caller (such as `stretchForms`) has already built the prism's convex hull and
 * decided side flatness at its tolerance, passing `known` reuses that hull and decision
 * without rebuilding a duplicate hull.
 */
export function prismForms(
  prism: readonly IAutoMovieVector3[],
  known?: { readonly cell: IModelForm | null; readonly flat: boolean },
  moments: boolean = true,
): IModelForm[] {
  const cell: IModelForm | null = known ? known.cell : convexCell(prism, moments);
  if (cell === null) return [];
  const flat: boolean = known ? known.flat : flatSided(cell, prism, SIDES);
  return flat
    ? [cell]
    : PRISM_TETRAHEDRA.flatMap((corners): IModelForm[] => {
        const part: IModelForm | null = convexCell(
          corners.map((k) => prism[k]!),
          moments,
        );
        return part === null ? [] : [part];
      });
}
