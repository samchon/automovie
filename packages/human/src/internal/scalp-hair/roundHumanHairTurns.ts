import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { HUMAN_HAIR_FOLD } from "./HUMAN_HAIR_FOLD";

/**
 * Round a fold where a combed or wound guide catches on a protrusion.
 *
 * Cut equal distances off the incident edges. The chord then bisects the
 * turn. Half the shorter edge leaves room for rounding at both ends. Keep
 * the original contact if the chord would go through skin. Work before
 * cutting to length so the rest of the curl supplies the consumed arc.
 *
 * @param cranium The same rest head and ears used by the comb.
 * @param points Root to tip, flat triples in metres, edited in place.
 * @returns Whether the path changed and needs its length checked.
 */
export function roundHumanHairTurns(
  cranium: IHumanHairCranium,
  points: number[],
): boolean {
  let changed: boolean = false;
  function at(i: number): AutoMovieVector3Tuple {
    return [points[i]!, points[i + 1]!, points[i + 2]!];
  }
  function outside(point: AutoMovieVector3Tuple): boolean {
    const ray: AutoMovieVector3Tuple = Vector.sub(point, cranium.centre);
    const direction: AutoMovieVector3Tuple | null = Vector.unit(ray);
    return direction !== null && Vector.norm(ray) >= (cranium.radius(direction) ?? 0);
  }
  for (let i: number = 3; i + 3 < points.length; i += 3) {
    const corner: AutoMovieVector3Tuple = at(i);
    const incoming: AutoMovieVector3Tuple = Vector.sub(corner, at(i - 3));
    const outgoing: AutoMovieVector3Tuple = Vector.sub(at(i + 3), corner);
    const a: number = Vector.norm(incoming);
    const b: number = Vector.norm(outgoing);
    const cosine: number = Vector.dot(incoming, outgoing) / (a * b);
    if (cosine > HUMAN_HAIR_FOLD) continue;
    // Back off the cut while it crosses the ear. Stop once the displacement
    // can no longer be resolved at the scale of the figure.
    const resolution: number = Math.sqrt(Number.EPSILON) * Math.max(a, b, Vector.norm(corner));
    // cos(turn / 2)² = (1 + cos(turn)) / 2. If even the bisected
    // turn folds, remove the backtrack and recheck both joins.
    if (1 + cosine <= 2 * HUMAN_HAIR_FOLD ** 2) {
      const before: AutoMovieVector3Tuple = at(i - 3);
      const after: AutoMovieVector3Tuple = at(i + 3);
      if (Vector.distance(before, after) > resolution && cranium.obstruct(before, after) === null) {
        points.splice(i, 3);
        changed = true;
        i = Math.max(0, i - 6);
      }
      continue;
    }
    for (let reach: number = Math.min(a, b) / 2; reach > resolution; reach /= 2) {
      const from: AutoMovieVector3Tuple = Vector.combine([[1, corner], [-reach / a, incoming]]);
      const to: AutoMovieVector3Tuple = Vector.combine([[1, corner], [reach / b, outgoing]]);
      if (Vector.distance(from, to) <= resolution) break;
      if (!outside(from) || !outside(to) || cranium.obstruct(from, to) !== null) continue;
      points.splice(i, 3, ...from, ...to);
      changed = true;
      i += 3;
      break;
    }
  }
  return changed;
}
