import type { IAutoMovieMesh } from "@automovie/interface";

import { HUMAN_HAIR_STRIP_COLUMNS as COLUMNS } from "./HUMAN_HAIR_STRIP_COLUMNS";
import type { IHumanHairStrip } from "./IHumanHairStrip";

/**
 * Emit the cards of a cut as one mesh, in their order from the scalp outward.
 *
 * The front of a card looks away from the head. It is wound both ways, so no renderer
 * turns the light on a back that shows.
 *
 * @reference any-hair native/src/card_geometry.cpp at 9279ff13 (Apache-2.0),
 *   `finish_strip`: the two triangles between four vertices.
 *
 * @param strips Cards of the cut.
 */
export function emitHumanHairCards(
  strips: readonly IHumanHairStrip[],
): IAutoMovieMesh {
  const join = (field: "colors" | "normals" | "positions" | "uvs"): number[] =>
    strips.flatMap((strip: IHumanHairStrip): number[] =>
      Array.from(strip[field]),
    );
  const indices: number[] = [];
  let first: number = 0;
  for (const { rows } of strips) {
    for (let row: number = 1; row < rows; ++row)
      for (let column: number = 1; column < COLUMNS; ++column) {
        const d: number = first + COLUMNS * row + column;
        const [a, b, c]: number[] = [d - COLUMNS - 1, d - COLUMNS, d - 1];
        indices.push(a!, b!, c!, b!, d, c!, a!, c!, b!, b!, c!, d);
      }
    first += COLUMNS * rows;
  }
  return {
    positions: join("positions"),
    indices,
    normals: join("normals"),
    uvs: join("uvs"),
    colors: join("colors"),
    skin: null,
  };
}
