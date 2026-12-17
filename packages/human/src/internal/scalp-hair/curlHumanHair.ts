import { AutoMovieCoreSolidVector as Vector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import { clearHumanHairStep } from "./clearHumanHairStep";

/**
 * Wind one combed guide into the helix of its curl class.
 *
 * Ported from the curl of `generate_procedural_groom`
 * (src/charbaby/hair/procedural_corpus.py at 047e164d, MIT, Copyright (c) 2026
 * charbaby contributors): the helix turns in the plane across each segment,
 * from a zero root displacement that eases in over the first quarter, and the
 * wound guide leaves the head again. With a length the result keeps equal
 * steps adding up to it, so straightening the hair recovers that length.
 *
 * @param cranium Head the guide stays outside.
 * @param points Combed axis, three numbers per point, metres.
 * @param helix Class helix.
 * @param phase Turn at the root, radians.
 * @param length Straightened length to keep, metres, or null for a level cut.
 */
export function curlHumanHair(
  cranium: IHumanHairCranium,
  points: readonly number[],
  helix: IHumanHairHelix,
  phase: number,
  length: number | null,
): number[] {
  const count: number = points.length / 3;
  function at(index: number): AutoMovieVector3Tuple {
    return [points[3 * index]!, points[3 * index + 1]!, points[3 * index + 2]!];
  }
  const arcs: Float64Array = new Float64Array(count);
  for (let k: number = 1; k < count; ++k)
    arcs[k] = arcs[k -
    1]! + Vector.distance(at(k - 1), at(k));
  const total: number = arcs[count - 1]!;
  const result: number[] = [...at(0)];
  let last: AutoMovieVector3Tuple = at(0);
  let drawn: AutoMovieVector3Tuple = last;
  const gap: number = 0.025 * cranium.breadth;
  for (let k: number = 1; k < count; ++k) {
    const point: AutoMovieVector3Tuple = at(k);
    const axis: AutoMovieVector3Tuple | null = Vector.unit(
      Vector.sub(point, at(k - 1)),
    );
    if (axis === null) throw new Error("A combed guide repeats a point.");
    const across: AutoMovieVector3Tuple = Vector.unit(
      Vector.cross(axis, Math.abs(axis[0]) > 0.85 ? [0, 0, 1] : [1, 0, 0]),
    )!;
    const rise: number = Math.min(1, 4 * arcs[k]! / total);
    const radius: number = helix.radius * rise * rise * (3 - 2 * rise);
    const angle: number = 2 * Math.PI * arcs[k]! / helix.pitch + phase;
    const wound: AutoMovieVector3Tuple = Vector.combine([
      [1, point],
      [radius * Math.cos(angle), across],
      [radius * Math.sin(angle), Vector.cross(axis, across)],
    ]);
    const move: AutoMovieVector3Tuple = Vector.sub(wound, drawn);
    const step: number = length === null
      ? Vector.norm(move)
      : length / (count - 1);
    const along: AutoMovieVector3Tuple = Vector.unit(move) ?? axis;
    const next: AutoMovieVector3Tuple =
      clearHumanHairStep(
        cranium,
        last,
        Vector.combine([
          [1, last],
          [step, along],
        ]),
        step,
        gap,
      );
    result.push(...next);
    last = next;
    drawn = wound;
  }
  return result;
}
