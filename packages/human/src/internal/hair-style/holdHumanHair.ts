import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import type { IHumanHairBody } from "./IHumanHairBody";

/**
 * Turn a step of a hair out of the head and the body, and keep its length.
 *
 * Put out and then back to its length, a point goes in again. So the step turns about
 * the point before it, toward the way out, by the least angle that leaves both.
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
    way[axis] = (path[at +
    axis]! -
    path[at - 3 +
    axis]!) / step;

  /** Read how far the step ends inside, and the way out of there. */
  const measure = (): number => {
    for (let axis: number = 0; axis < 3; ++axis)
      point[axis] = path[at - 3 +
      axis]! + step * way[axis]!;
    out.set(point);
    shell.clear(point, 0, margin);
    if (side !== 0) body.clear(point, 0, margin, side);
    for (let axis: number = 0; axis < 3; ++axis)
      out[axis] = point[axis]! - out[axis]!;
    return AutoMovieGeometryMath.hypot(out[0]!, out[1]!, out[2]!);
  };

  // The head and the body may each ask for a way out of its own.
  for (let turn: number = 0; turn < TURNS; ++turn) {
    const deep: number = measure();
    if (deep <= NEAR) return;
    const share: number = (way[0]! * out[0]! +
      way[1]! * out[1]! +
      way[2]! * out[2]!) /
      deep;
    const across: number = Math.sqrt(Math.max(0, 1 - share * share));
    // A step that already goes straight out can turn no further.
    const straight: boolean = across < STRAIGHT;
    if (straight && share > 0) return;
    const from: Float64Array = way.slice();
    const up: Float64Array = out.map((value: number): number => value / deep);
    if (straight) {
      // Straight in has no unique turning plane. Pick a perpendicular.
      const [x, y, z]: Float64Array = from;
      if (Math.abs(x!) < Math.abs(y!)) up.set([0, -z!, y!]);
      else up.set([-z!, 0, x!]);
      const norm: number = AutoMovieGeometryMath.hypot(up[0]!, up[1]!, up[2]!);
      for (let axis: number = 0; axis < 3; ++axis) up[axis]! /= norm;
    }
    const aim = (angle: number): void => {
      const s: number = AutoMovieGeometryMath.sin(angle) /
        (straight ? 1 : across);
      const c: number = AutoMovieGeometryMath.cos(angle) -
        (straight ? 0 : s * share);
      for (let axis: number = 0; axis < 3; ++axis)
        way[axis] = c * from[axis]! + s * up[axis]!;
    };
    let low: number = 0;
    let high: number = straight
      ? Math.PI
      : AutoMovieGeometryMath.atan2(across, share);
    for (let half: number = 0; half < HALVES; ++half) {
      const middle: number = (low + high) / 2;
      aim(middle);
      if (measure() > NEAR) low = middle;
      else high = middle;
    }
    aim(high);
    for (let axis: number = 0; axis < 3; ++axis)
      path[at +
      axis] = path[at - 3 +
      axis]! + step * way[axis]!;
  }
}

/** Depth that counts as outside, a hundredth of a millimetre, metres. */
const NEAR: number = 0.00001;

/** Sine of an angle under which two directions are one. */
const STRAIGHT: number = 1e-6;

/** Ways out that are tried one after the other. */
const TURNS: number = 4;

/** Halvings of a half turn, down to less than a thousandth of a radian. */
const HALVES: number = 12;
