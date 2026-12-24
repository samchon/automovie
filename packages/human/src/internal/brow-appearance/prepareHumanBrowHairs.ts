import type { IAutoMovieQuaternion } from "@automovie/interface";

import { HUMAN_BROW_GROOM } from "./HUMAN_BROW_GROOM";
import type { IHumanBrowDraw } from "./IHumanBrowDraw";
import type { IHumanBrowHairs } from "./IHumanBrowHairs";
import type { IHumanBrowLayout } from "./IHumanBrowLayout";
import type { IHumanBrowLine } from "./IHumanBrowLine";
import type { IHumanBrowSupport } from "./IHumanBrowSupport";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";
import { bindHumanBrowHairs } from "./bindHumanBrowHairs";
import { coverHumanBrow } from "./coverHumanBrow";
import { layoutHumanBrowHairs } from "./layoutHumanBrowHairs";
import { placeHumanBrowHairs } from "./placeHumanBrowHairs";

/**
 * Grow the hairs of one brow on the rest skin.
 *
 * Every hair is laid out from the front, and each of its points is bound to the
 * skin behind it.
 *
 * @reference Humanoit src/portrait/brows.js at ab8ca9cf (MIT), `browWarp`: these two
 *   steps.
 *
 * @param surface Rest skin.
 * @param line Middle line of the side.
 * @param side The wearer's side.
 * @param thickness Authored factor on the brow's height.
 * @param density Authored density.
 * @param seed The person's seed.
 * @param length Mean length of a hair over the body of the brow, millimetres.
 * @returns The hairs, or null on a surface that backs none of them.
 */
export function prepareHumanBrowHairs(
  surface: Pick<IHumanBrowSurface, "indices" | "positions">,
  line: IHumanBrowLine,
  side: "left" | "right",
  thickness: number,
  density: number,
  seed: number,
  length: number = HUMAN_BROW_GROOM.length.body,
): IHumanBrowHairs | null {
  const { segments }: typeof HUMAN_BROW_GROOM = HUMAN_BROW_GROOM;
  const rows: number = segments + 1;
  const { places, shades }: IHumanBrowLayout = layoutHumanBrowHairs(
    line,
    side,
    thickness,
    density,
    seed,
    length,
  );
  const count: number = places.length / 3;
  const sign: number = side === "right" ? 1 : -1;
  const support: IHumanBrowSupport = bindHumanBrowHairs(
    surface,
    places,
    sign,
    line.front,
  );
  if (support.missing === count) return null;
  const uvs: Float32Array = new Float32Array(2 * count);
  const indices: Uint32Array = new Uint32Array(6 * shades.length * segments);
  let entry: number = 0;
  for (let vertex: number = 0; vertex < count; vertex += 2) {
    const row: number = vertex / 2 % rows;
    uvs[2 * vertex + 1] = row / segments;
    uvs[2 * vertex + 3] = row / segments;
    uvs[2 * vertex + 2] = 1;
    if (row === 0) continue;
    // Hairs run outward, so the two sides wind in opposite orders.
    indices.set(
      sign > 0
        ? [vertex - 2, vertex - 1, vertex, vertex - 1, vertex + 1, vertex]
        : [vertex - 2, vertex, vertex - 1, vertex - 1, vertex, vertex + 1],
      entry,
    );
    entry += 6;
  }
  const rest: IHumanBrowDraw = {
    positions: new Float32Array(3 * count),
    normals: new Float32Array(3 * count),
  };
  placeHumanBrowHairs(support, surface.positions, rest);
  return {
    cards: coverHumanBrow(surface, rest.positions, support, rows, sign, line.front),
    count,
    vertices: Uint32Array.from(new Set(support.corners)).sort(),
    corners: support.corners,
    weights: support.weights,
    missing: support.missing,
    shades,
    uvs,
    indices,
    sample(
      posed: ArrayLike<number>,
      out: IHumanBrowDraw = {
        positions: new Float32Array(3 * count),
        normals: new Float32Array(3 * count),
      },
      turn?: IAutoMovieQuaternion,
    ): IHumanBrowDraw {
      placeHumanBrowHairs(support, posed, out, turn);
      return out;
    },
  };
}
