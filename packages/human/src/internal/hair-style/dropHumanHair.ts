import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import type { IHumanHairBody } from "./IHumanHairBody";
import { holdHumanHair } from "./holdHumanHair";
import { roundHumanHair } from "./roundHumanHair";

/**
 * Let a hair fall by its weight from a point on, outside the head and the body.
 *
 * Each step turns toward the ground by the weight of the hair below it, so a
 * short end stands and a long one hangs. A step along the skin keeps its length.
 *
 * @reference [GroomLab](https://github.com/thekesslereffect/groomlab): gravity: `bend = ds Lb²
 *   / (2 l³)` with the bending length `l` of 4.6 cm, and the turned share `1 - exp(-2 bend /
 *   pi)`. The method alone is taken
 *
 * @param path Points from the centre of the head, metres, filled from `from` on.
 * @param from Index of the first point to fill, at least two.
 * @param step Length of a step, metres.
 * @param heading Unit direction of the step before, changed in place.
 * @param shell Skin of the head.
 * @param body Body under it.
 * @param margin Clearance from both, metres.
 * @param turn Turn of the ends toward the head over the last third, radians.
 * @param stiff Index of the first point that the weight acts on.
 * @returns Side of the body it went down on, zero above it.
 */
export function dropHumanHair(
  path: Float64Array,
  from: number,
  step: number,
  heading: Float64Array,
  shell: IHumanHairShell,
  body: IHumanHairBody,
  margin: number,
  turn: number,
  stiff: number,
): number {
  const last: number = path.length / 3 - 1;
  const bent: number = Math.max(
    1,
    Math.min(last - from + 1, Math.round(last / 3)),
  );
  const clearance: Float64Array = new Float64Array(3);
  const way: Float64Array = new Float64Array(3);
  let side: number = 0;
  let rests: boolean = false;
  // Way along the body since the hair first met it, metres.
  let rested: number = 0;
  for (let k: number = from; k <= last; ++k) {
    const at: number = 3 * k;
    const x: number = path[at - 3]!;
    const y: number = path[at - 2]!;
    const z: number = path[at - 1]!;
    const below: number = (last - k + 1) * step;
    const share: number = k < stiff
      ? 0
      : 1 - AutoMovieGeometryMath.exp(-step * below * below / (Math.PI * AutoMovieGeometryMath.pow(BENDING, 3)));
    heading[0]! *= 1 - share;
    heading[1] = (1 - share) * heading[1]! - share;
    heading[2]! *= 1 - share;
    if (k > last - bent && turn !== 0) curlIn(heading, x, z, turn / bent);
    const above: boolean = y > shell.base;
    const far: number = above ? AutoMovieGeometryMath.hypot(x, y, z) : 0;
    // Near the skin nothing goes into it.
    if (above && far - shell.radius(x, y, z) < 1.5 * margin) {
      const inward: number = (heading[0]! * x +
        heading[1]! * y +
        heading[2]! * z) /
        far;
      if (inward < 0) {
        heading[0]! -= inward * x / far;
        heading[1]! -= inward * y / far;
        heading[2]! -= inward * z / far;
      }
    }
    unit(heading);
    for (let axis: number = 0; axis < 3; ++axis)
      path[at +
      axis] = path[at - 3 +
      axis]! + step * heading[axis]!;
    if (side === 0 && path[at +
      1]! < body.roof + 0.03)
      side = body.side(path[at]!, path[at + 2]!);
    const flat: number = Math.max(1e-6, AutoMovieGeometryMath.hypot(x, z));
    const out: number = Math.max(0, (heading[0]! * x + heading[2]! * z) / flat);
    let met: boolean = false;
    for (let pass: number = 0; pass < 3; ++pass) {
      const px: number = path[at]!;
      const py: number = path[at + 1]!;
      const pz: number = path[at + 2]!;
      shell.clear(path, at, margin);
      const yBefore: number = path[at + 1]!;
      if (side !== 0 && body.clear(path, at, margin, side)) {
        met = true;
        rests = true;
        // Glide horizontally only while resting on top of the shoulder, never
        // kicking hair away from the vertical chest or back wall once past the ridge.
        if (path[at + 1]! > yBefore)
          path[at]! +=
            0.22 * step * side * (CREEP +
            (1 -
            CREEP) * Math.max(0, 1 - rested / SLIDE));
      }
      for (let axis: number = 0; axis < 3; ++axis)
        way[axis] = path[at +
        axis]! - path[at - 3 +
        axis]!;
      unit(way);
      for (let axis: number = 0; axis < 3; ++axis)
        path[at +
        axis] = path[at - 3 +
        axis]! + step * way[axis]!;
      // Clearance and length projection have fixed inputs for this step.
      // Another pass starting at the same point repeats the same contact.
      if (Object.is(px, path[at]) && Object.is(py, path[at + 1]) &&
          Object.is(pz, path[at + 2])) break;
    }
    holdHumanHair(path, at, step, shell, body, margin, side, clearance);
    for (let axis: number = 0; axis < 3; ++axis)
      way[axis] = (path[at +
      axis]! -
      path[at - 3 +
      axis]!) / step;
    // The body only holds the hair off. It gives it no way of its own. An ear
    // likewise, or a short end would stand out below it.
    if (met) {
      rested += step;
      heading[0]! *= 0.5;
      heading[1] = 0.5 * heading[1]! - 0.5;
      heading[2]! *= 0.5;
      unit(heading);
    } else {
      heading.set(way);
      const more: number = (way[0]! * x + way[2]! * z) / flat - out;
      if (more > 0 && way[1]! < 0) {
        heading[0]! -= more * x / flat;
        heading[2]! -= more * z / flat;
        unit(heading);
      }
    }
  }
  if (rests) roundHumanHair(path, from, step, shell, body, margin, side);
  return side;
}

/** Turn a heading about the level line round the head, from down toward the head. */
function curlIn(
  heading: Float64Array,
  x: number,
  z: number,
  angle: number,
): void {
  const away: number = Math.max(1e-6, AutoMovieGeometryMath.hypot(x, z));
  // The axis is the ground's direction crossed with the way to the head.
  const ax: number = z / away;
  const az: number = -x / away;
  const [hx, hy, hz]: number[] = [heading[0]!, heading[1]!, heading[2]!];
  const c: number = AutoMovieGeometryMath.cos(angle);
  const s: number = AutoMovieGeometryMath.sin(angle);
  const dot: number = (1 - c) * (ax * hx! + az * hz!);
  heading[0] = c * hx! - s * az * hy! + dot * ax;
  heading[1] = c * hy! + s * (az * hx! - ax * hz!);
  heading[2] = c * hz! + s * ax * hy! + dot * az;
}

function unit(v: Float64Array): void {
  const size: number = AutoMovieGeometryMath.hypot(v[0]!, v[1]!, v[2]!) || 1;
  v[0]! /= size;
  v[1]! /= size;
  v[2]! /= size;
}

/** ESTIMATE: share of its slide that hair on a shoulder keeps, so that long hair still passes over the edge. */
const CREEP: number = 0.35;

/**
 * Way over which hair on a shoulder slows down, metres.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the arc of 0.18 m over which it
 *   spreads the way round an obstacle. It turns the hair before the contact, where this slows
 *   its slide after it
 */
const SLIDE: number = 0.18;

/** Length at which a hair bends under its own weight, metres. */
const BENDING: number = 0.046;
