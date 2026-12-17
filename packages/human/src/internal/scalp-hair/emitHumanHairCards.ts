import { AutoMovieCoreSolidVector as Vector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

import { HUMAN_HAIR_CARD } from "../hair-material/HUMAN_HAIR_CARD";
import type { IHumanHairStrands } from "./IHumanHairStrands";

/**
 * Lay one flat card along each guide, facing out of the skin at its root.
 *
 * Ported from any-hair's native/src/card_geometry.cpp at 9279ff132f
 * (Apache-2.0, Copyright 2026 DSH Studio) for a body card of two columns.
 * `build_strip` opens the card from 0.80 of its width over the first 0.23 of its
 * length and closes it to 0.34 from 0.54 on, `finish_strip` places the part of
 * the tile it shows, and `make_sections` takes the root's surface normal across
 * the mean of the two directions at each point and carries it along the hair.
 *
 * The source also steers that normal toward a scanned hair surface and narrows a
 * card whose corner comes too near the head. This groom has no scanned surface,
 * and the corners of these cards are not checked against the skin.
 *
 * @param strands Guides in figure metres.
 * @param width Full width of a card, metres.
 */
export function emitHumanHairCards(
  strands: IHumanHairStrands,
  width: number,
): IAutoMovieMesh {
  const { points, starts, normals: roots }: IHumanHairStrands = strands;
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
    const arcs: number[] = [0];
    const steps: AutoMovieVector3Tuple[] = [];
    for (let k: number = 1; k < count; ++k) {
      const step: AutoMovieVector3Tuple = Vector.sub(
        at(first + k),
        at(first + k - 1),
      );
      arcs.push(arcs[k - 1]! + Vector.norm(step));
      steps.push(direct(step));
    }
    let along: AutoMovieVector3Tuple = steps[0]!;
    let facing: AutoMovieVector3Tuple = [
      roots[3 * guide]!, roots[3 * guide + 1]!, roots[3 * guide + 2]!,
    ];
    for (let k: number = 0; k < count; ++k) {
      const point: AutoMovieVector3Tuple = at(first + k);
      const next: AutoMovieVector3Tuple = direct(
        Vector.combine([
          [1, steps[Math.max(0, k - 1)]!],
          [1, steps[Math.min(count - 2, k)]!],
        ]),
      );
      if (k > 0) facing = transport(facing, along, next);
      along = next;
      const lateral: AutoMovieVector3Tuple = direct(
        Vector.cross(along, facing),
      );
      facing = Vector.cross(lateral, along);
      const v: number = arcs[k]! / arcs[count - 1]!;
      const across: number = width *
        (0.8 + 0.2 * ramp(v / 0.23)) *
        (1 - 0.66 * ramp((v - 0.54) / 0.46));
      for (const side of [0, 1]) {
        positions.push(
          ...Vector.combine([[1, point], [(side - 0.5) * across, lateral]]),
        );
        normals.push(...facing);
        uvs.push(
          texel(0.03 + 0.94 * side, HUMAN_HAIR_CARD.width),
          texel(0.035 + 0.965 * v, HUMAN_HAIR_CARD.height),
        );
      }
      if (k > 0) {
        const low: number = 2 * (first + k) - 2;
        indices.push(low, low + 1, low + 3, low, low + 3, low + 2);
      }
    }
  }
  if (!positions.every(Number.isFinite))
    throw new RangeError("A hair card left the representable range.");
  return { positions, normals, uvs, indices, skin: null };
}

/**
 * Carry a vector through the smallest turn between two unit directions, the
 * source's `transport_section` in native/src/geodesic_and_clumps.cpp.
 */
function transport(
  vector: AutoMovieVector3Tuple,
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const cosine: number = Vector.dot(from, to);
  if (cosine < -0.999)
    return direct(
      Vector.combine([
        [1, vector],
        [-Vector.dot(vector, to), to],
      ]),
    );
  const axis: AutoMovieVector3Tuple = Vector.cross(from, to);
  const turn: AutoMovieVector3Tuple = Vector.cross(axis, vector);
  return direct(
    Vector.combine([
      [1, vector],
      [1, turn],
      [1 / (1 + cosine), Vector.cross(axis, turn)],
    ]),
  );
}

function direct(vector: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const unit: AutoMovieVector3Tuple | null = Vector.unit(vector);
  if (unit === null) throw new Error("A hair guide has no direction or side.");
  return unit;
}

/** Image coordinate of a share of the tile between its outer texel centres. */
function texel(share: number, size: number): number {
  const { gutter }: typeof HUMAN_HAIR_CARD = HUMAN_HAIR_CARD;
  return (gutter + 0.5 + share * (size - 2 * gutter - 1)) / size;
}

function ramp(value: number): number {
  const x: number = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
}
