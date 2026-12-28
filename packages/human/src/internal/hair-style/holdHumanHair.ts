import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import type { IHumanHairBody } from "./IHumanHairBody";

/**
 * Turn a step of a hair out of the head and the body, and keep its length.
 *
 * Put out and then back to its length, a point goes in again. So the step turns about
 * the point before it, toward the way out. A step of length `s` whose direction has the
 * share `c` along that way ends `d` deeper than the plane that touches the skin there, and
 * the share `c + d / s` ends it on the plane. A round head lies wholly behind the plane. Skin that
 * rises over it is met again from the new place.
 *
 * @param path Points from the centre of the head, metres, changed in place.
 * @param at Offset of the point that moves. The point before it lies outside.
 * @param step Length of the step, metres.
 * @param shell Skin of the head.
 * @param body Body under it.
 * @param margin Clearance from both, metres.
 * @param side Side of the body on which the hair goes down, zero above it.
 */
export function holdHumanHair(
  path: Float64Array,
  at: number,
  step: number,
  shell: IHumanHairShell,
  body: IHumanHairBody,
  margin: number,
  side: number,
): void {
  // A hair that ended before stays on one point.
  if (step < NEAR) return;
  const way: Float64Array = new Float64Array(3);
  const out: Float64Array = new Float64Array(3);
  const point: Float64Array = new Float64Array(3);
  for (let axis: number = 0; axis < 3; ++axis)
    way[axis] = (path[at + axis]! - path[at - 3 + axis]!) / step;

  // The head and the body may each ask for a way out of its own.
  for (let turn: number = 0; turn < TURNS; ++turn) {
    for (let axis: number = 0; axis < 3; ++axis)
      point[axis] = path[at - 3 + axis]! + step * way[axis]!;
    out.set(point);
    shell.clear(point, 0, margin);
    if (side !== 0) body.clear(point, 0, margin, side);
    for (let axis: number = 0; axis < 3; ++axis) out[axis] = point[axis]! - out[axis]!;
    const deep: number = AutoMovieGeometryMath.hypot(out[0]!, out[1]!, out[2]!);
    if (deep <= NEAR) return;
    for (let axis: number = 0; axis < 3; ++axis) out[axis]! /= deep;
    const [x, y, z]: Float64Array = out;
    const share: number = way[0]! * x! + way[1]! * y! + way[2]! * z!;
    const across: number = Math.sqrt(Math.max(0, 1 - share * share));
    // A step that already goes straight out can turn no further.
    if (across < STRAIGHT && share > 0) return;
    if (across < STRAIGHT) {
      // Straight in has no unique turning plane. Pick a perpendicular.
      if (Math.abs(x!) < Math.abs(y!)) way.set([0, -z!, y!]);
      else way.set([-z!, 0, x!]);
      const norm: number = AutoMovieGeometryMath.hypot(way[0]!, way[1]!, way[2]!);
      for (let axis: number = 0; axis < 3; ++axis) way[axis]! /= norm;
    } else for (let axis: number = 0; axis < 3; ++axis) way[axis] = (way[axis]! - share * out[axis]!) / across;
    const wanted: number = Math.min(1, share + deep / step);
    const beside: number = Math.sqrt(1 - wanted * wanted);
    for (let axis: number = 0; axis < 3; ++axis) {
      way[axis] = beside * way[axis]! + wanted * out[axis]!;
      path[at + axis] = path[at - 3 + axis]! + step * way[axis]!;
    }
  }
}

/** Depth that counts as outside, a hundredth of a millimetre, metres. */
const NEAR: number = 0.00001;

/** Sine of an angle under which two directions are one. */
const STRAIGHT: number = 1e-6;

/** Ways out that are tried one after the other. */
const TURNS: number = 4;
