import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { HUMAN_HAIR_FOLD } from "./HUMAN_HAIR_FOLD";

/**
 * Keep the end of one fixed-length step clear of the head.
 *
 * An end nearer the centre than the skin plus its gap turns outward about the
 * fixed start until it lies at that distance, in the plane it already had with
 * the centre. A step too short to reach it points straight out. A step that
 * enters the skin, as at an ear, turns toward the outside of what it entered.
 * The skin met along the turned end can stand farther out, so each pass keeps
 * the farthest distance asked for and checks again.
 *
 * From the collision and segment projection of
 * `generate_length_locked_combed_guides` (src/charbaby/hair/length_matrix_comb.py
 * at 047e164d, MIT, Copyright (c) 2026 charbaby contributors). The source
 * pushes the end out, then restores the length, which draws it back in. Four
 * rounds of that left one point in 30,419 of a wavy cut half a millimetre under
 * the skin, where the step ran almost straight in. Here the law of cosines
 * meets both the length and the distance at once.
 *
 * @param cranium Head to stay outside.
 * @param from Fixed start of the step.
 * @param to Proposed end.
 * @param length Length the step keeps, metres.
 * @param gap Distance to keep from the skin along the ray from the centre.
 * @param least Distance at which the proposed end may stay where it is. The
 *   source's fairing moves only points nearer than 2.8 mm, and to 3.2 mm.
 * @param incoming Direction to keep moving along, or the root's surface
 *   normal on a step leaving a facet.
 */
export function clearHumanHairStep(
  cranium: Pick<IHumanHairCranium, "centre" | "obstruct" | "radius">,
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
  length: number,
  gap: number,
  least: number = gap,
  incoming?: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const start: AutoMovieVector3Tuple = Vector.sub(from, cranium.centre);
  const distance: number = Vector.norm(start);
  const up: AutoMovieVector3Tuple | null = Vector.unit(start);
  let end: AutoMovieVector3Tuple = to;
  let shell: number = 0;
  // Distance the end stands at by construction, which rounding can miss.
  let reached: number = 0;
  for (let pass: number = 0; pass < PASSES; ++pass) {
    const exit: AutoMovieVector3Tuple | null = cranium.obstruct(from, end);
    if (exit !== null) {
      const out: AutoMovieVector3Tuple | null = Vector.unit(
        Vector.sub(exit, cranium.centre),
      );
      const along: AutoMovieVector3Tuple | null = out === null
        ? null
        : Vector.unit(
            Vector.sub(
              Vector.combine([
                [1, exit],
                [gap, out],
              ]),
              from,
            ),
          );
      if (along === null) return end;
      end = Vector.combine([[1, from], [length, along]]);
      reached = 0;
      continue;
    }
    const ray: AutoMovieVector3Tuple = Vector.sub(end, cranium.centre);
    const outward: AutoMovieVector3Tuple | null = Vector.unit(ray);
    const skin: number | null = outward === null
      ? null
      : cranium.radius(outward);
    if (
      up === null ||
      skin === null ||
      Math.max(Vector.norm(ray), reached) >= skin + (end === to ? least : gap)
    ) {
      if (incoming === undefined ||
          Vector.dot(incoming, Vector.sub(end, from)) > length * HUMAN_HAIR_FOLD) return end;
      break;
    }
    shell = Math.max(shell, skin + gap);
    const rise: number = (shell * shell -
      distance * distance -
      length * length) /
      (2 *
      distance *
      length);
    if (rise >= 1) {
      end = Vector.combine([[1, from], [length, up]]);
      break;
    }
    const step: AutoMovieVector3Tuple = Vector.sub(end, from);
    const aside: AutoMovieVector3Tuple | null =
      Vector.unit(Vector.combine([[1, step], [-Vector.dot(step, up), up]])) ??
      // A step straight in has no plane of its own.
      Vector.unit(Vector.cross(up, Math.abs(up[0]) > 0.85 ? [0, 0, 1] : [1, 0, 0]));
    if (aside === null) throw new Error("Cannot construct a hair step tangent");
    end = Vector.combine([
      [1, from], [length * rise, up], [length * Math.sqrt(Math.max(0, 1 - rise * rise)), aside],
    ]);
    reached = shell;
  }
  // A radial push at the ear can run into the underside of the helix again.
  // Check the final chord too, including a step too short to reach its gap.
  if (up === null) return end;
  const open: boolean = cranium.obstruct(from, end) === null;
  if (open && (incoming === undefined ||
      Vector.dot(incoming, Vector.sub(end, from)) > length * HUMAN_HAIR_FOLD)) return end;
  return detour(cranium, from, Vector.sub(to, from), up, length, gap, incoming);
}

/** Find a clear step under an overhang that a radial push cannot clear. */
function detour(
  cranium: Pick<IHumanHairCranium, "centre" | "obstruct" | "radius">,
  from: AutoMovieVector3Tuple,
  aim: AutoMovieVector3Tuple,
  up: AutoMovieVector3Tuple,
  length: number,
  gap: number,
  incoming?: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const axis: AutoMovieVector3Tuple = incoming ?? up;
  const side: AutoMovieVector3Tuple | null =
    Vector.unit(Vector.cross(axis, incoming === undefined ? aim : up)) ??
    Vector.unit(Vector.cross(axis, Math.abs(axis[0]) > 0.85 ? [0, 0, 1] : [1, 0, 0]));
  if (side === null) throw new Error("Cannot construct a hair step tangent");
  const forward: AutoMovieVector3Tuple = Vector.cross(side, axis);

  // Test the faces, edges and corners of a cube in the step's frame. Keep
  // the smallest turn reaching the gap, or the greatest attainable clearance
  // among these directions if the step cannot reach that far. Keep moving
  // forward along a straight guide even when trapped under the ear. Bisect
  // the last octant so a lateral step still advances along the guide.
  let best: AutoMovieVector3Tuple | null = null;
  let space: number = 0;
  let alignment: number = -Infinity;
  for (const y of incoming === undefined ? [1, 0, -1] : [1, 0])
    for (const x of [1, 0, -1])
      for (const z of [0, 1, -1]) {
        if (x === 0 && y === 0 && z === 0) continue;
        const advance: number = incoming !== undefined && y === 0
          ? Math.hypot(x, z) * Math.tan(Math.PI / 8)
          : y;
        const along: AutoMovieVector3Tuple | null = Vector.unit(
          Vector.combine([[x, forward], [advance, axis], [z, side]]),
        );
        if (along === null) continue;
        const score: number = Vector.dot(along, aim);
        if (space === gap && score <= alignment) continue;
        const candidate: AutoMovieVector3Tuple = Vector.combine([[1, from], [length, along]]);
        if (incoming !== undefined &&
            Vector.dot(incoming, Vector.sub(candidate, from)) <= HUMAN_HAIR_FOLD * length) continue;
        if (cranium.obstruct(from, candidate) !== null) continue;
        const ray: AutoMovieVector3Tuple = Vector.sub(candidate, cranium.centre);
        const direction: AutoMovieVector3Tuple | null = Vector.unit(ray);
        if (direction === null) continue;
        const available: number = Math.min(gap, Vector.norm(ray) - (cranium.radius(direction) ?? 0));
        if (available < space || (available === space && score <= alignment)) continue;
        best = candidate;
        space = available;
        alignment = score;
      }
  // A recess can have no forward exit. Clear the skin first and let the
  // length cut round the resulting turn, as it does with a wound guide.
  if (best === null && incoming !== undefined)
    return detour(cranium, from, aim, up, length, gap);
  if (best === null) throw new Error("No clear direction found for a hair step.");
  return best;
}

/** Passes of clearing one step, the fairing passes of the ported source. */
const PASSES: number = 4;
