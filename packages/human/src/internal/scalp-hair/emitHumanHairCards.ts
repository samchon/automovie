import type { AutoMovieVector3Tuple, IAutoMovieMesh } from "@automovie/interface";

import type { IHumanHairAtlas } from "./IHumanHairAtlas";
import type { IHumanHairCard } from "./IHumanHairCard";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairTile } from "./IHumanHairTile";
import { bendHumanHairNormal } from "./bendHumanHairNormal";

/**
 * Emit the strips of a cut as one mesh over its atlas.
 *
 * The light falls on the outward direction of the head bent toward the open side
 * of the lock, as on a ribbon of `emitHumanHairRibbons`, and not on the flat of
 * a strip. The front of a strip looks away from the head. Its back turns that
 * normal around, so hair seen from inside takes the light of its own side.
 *
 * @param strands Hair of the cut.
 * @param shade Light that reaches it.
 * @param centre Middle of the head, figure metres.
 * @param cards Strips in the order of the atlas.
 * @param atlas Their pictures.
 */
export function emitHumanHairCards(
  strands: IHumanHairStrands,
  shade: Pick<IHumanHairShade, "tilts">,
  centre: AutoMovieVector3Tuple,
  cards: readonly IHumanHairCard[],
  atlas: Pick<IHumanHairAtlas, "size" | "tiles">,
): IAutoMovieMesh {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  cards.forEach(({ rows, rails, columns, along, group }: IHumanHairCard, i: number): void => {
    const { x, y, width, height }: IHumanHairTile = atlas.tiles[i]!;
    rows.forEach((row: number, r: number): void => {
      const tilt: number = 3 * (strands.points * group.leader + row);
      for (let column: number = 0; column < columns; ++column) {
        const at: number = 3 * (columns * row + column);
        const vertex: number = positions.length / 3;
        const px: number = rails[at]!;
        const py: number = rails[at + 1]!;
        const pz: number = rails[at + 2]!;
        positions.push(px, py, pz);
        normals.push(...bendHumanHairNormal(px - centre[0], py - centre[1], pz - centre[2], shade.tilts[tilt]!, shade.tilts[tilt + 2]!));
        uvs.push((x + width * column / (columns - 1)) / atlas.size, (y + height * along[row]!) / atlas.size);
        if (r === 0 || column === 0) continue;
        indices.push(
          vertex - columns - 1, vertex - 1, vertex - columns,
          vertex - 1, vertex, vertex - columns,
        );
      }
    });
  });
  return { positions, indices, normals, uvs, skin: null };
}
