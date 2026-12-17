import { AutoMovieCoreSolidVector as Vector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

import { HUMAN_HAIR_STROKES } from "../hair-material/HUMAN_HAIR_STROKES";
import type { IHumanHairStrands } from "./IHumanHairStrands";

/**
 * Lay one ribbon along each guide, facing away from the head's centre.
 *
 * The ribbon's width runs across the guide and the outward ray, carried on
 * where the two align. Its strokes are the straight cards' atlas, read from the
 * root row to the row where a stroke keeps the tip share of its width, so a cut
 * ends blunt. Direct mode lays each stroke as its own tapering strip.
 *
 * @param strands Guides in figure metres.
 * @param centre Head centre the ribbons face away from.
 * @param width Width of the full set of atlas strokes, metres.
 * @param representation Masked `cards` or `direct` stroke strips.
 */
export function emitHumanHairRibbons(
  strands: IHumanHairStrands,
  centre: AutoMovieVector3Tuple,
  width: number,
  representation: "cards" | "direct",
): IAutoMovieMesh {
  const { points, starts }: IHumanHairStrands = strands;
  const strips: readonly { readonly left: number; readonly right: number; readonly tip: number }[] =
    representation === "cards"
      ? [{ left: 0, right: 1, tip: Infinity }]
      : HUMAN_HAIR_STROKES;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  function at(index: number): AutoMovieVector3Tuple {
    return [points[3 * index]!, points[3 * index + 1]!, points[3 * index + 2]!];
  }
  for (let guide: number = 0; guide + 1 < starts.length; ++guide) {
    const first: number = starts[guide]!;
    const count: number = starts[guide + 1]! - first;
    let facing: AutoMovieVector3Tuple | null = null;
    const frames: { readonly point: AutoMovieVector3Tuple; readonly across: AutoMovieVector3Tuple; readonly normal: AutoMovieVector3Tuple }[] = [];
    for (let k: number = 0; k < count; ++k) {
      const point: AutoMovieVector3Tuple = at(first + k);
      const along: AutoMovieVector3Tuple | null = Vector.unit(
        Vector.sub(
          at(first + Math.min(count - 1, k + 1)),
          at(first + Math.max(0, k - 1)),
        ),
      );
      const outward: AutoMovieVector3Tuple | null = Vector.unit(
        Vector.sub(point, centre),
      );
      if (along === null || outward === null)
        throw new Error("A hair guide has no direction.");
      const flat: AutoMovieVector3Tuple = Vector.sub(
        outward,
        Vector.scale(along, Vector.dot(outward, along)),
      );
      // An outward hair has no outward side of its own. Keep its last one.
      const normal: AutoMovieVector3Tuple | null = Vector.norm(flat) > 1e-3 || facing === null
        ? Vector.unit(flat)
        : Vector.unit(
            Vector.sub(facing, Vector.scale(along, Vector.dot(facing, along))),
          );
      if (normal === null) throw new Error("A hair guide has no facing side.");
      facing = normal;
      frames.push({
        point,
        normal,
        across: Vector.scale(Vector.cross(along, normal), width),
      });
    }
    for (const { left, right, tip } of strips) {
      const base: number = positions.length / 3;
      frames.forEach(
        (
          { point, normal, across }: (typeof frames)[number],
          k: number,
        ): void => {
          const v: number = (1 - TIP) * k / (count - 1);
          const inset: number = (right - left) / 2 * (v / tip);
          for (const u of [left + inset, right - inset]) {
            positions.push(...Vector.combine([[1, point], [u - 0.5, across]]));
            normals.push(...normal);
            uvs.push(u, v);
          }
          if (k > 0) {
            const low: number = base + 2 * k - 2;
            indices.push(low, low + 1, low + 3, low, low + 3, low + 2);
          }
        },
      );
    }
  }
  if (!positions.every(Number.isFinite))
    throw new RangeError("A hair ribbon left the representable range.");
  return { positions, normals, uvs, indices, skin: null };
}

/**
 * Share of its root width a fibre keeps at a cut tip.
 * Source: TressFX `m_FiberRatio` (src/TressFX/TressFXSettings.h at ba0bdacd,
 * MIT), which its strand shader applies linearly along the strand.
 */
const TIP: number = 0.463;
