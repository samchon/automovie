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
 * @param point Three private scratch coordinates for clearance queries.
 */
export function holdHumanHair(
  path: Float64Array,
  at: number,
  step: number,
  shell: IHumanHairShell,
  body: IHumanHairBody,
  margin: number,
  side: number,
  point: Float64Array = new Float64Array(3),
): void {
  // A hair that ended before stays on one point.
  if (step < NEAR) return;
  const px: number = path[at - 3]!;
  const py: number = path[at - 2]!;
  const pz: number = path[at - 1]!;
  let wx: number = (path[at]! - px) / step;
  let wy: number = (path[at + 1]! - py) / step;
  let wz: number = (path[at + 2]! - pz) / step;
  for (let turn: number = 0; turn < TURNS; ++turn) {
    const ax: number = px + step * wx;
    const ay: number = py + step * wy;
    const az: number = pz + step * wz;
    point[0] = ax;
    point[1] = ay;
    point[2] = az;
    shell.clear(point, 0, margin);
    if (side !== 0) body.clear(point, 0, margin, side);
    const dx: number = point[0]! - ax;
    const dy: number = point[1]! - ay;
    const dz: number = point[2]! - az;
    const deep: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
    if (deep <= NEAR) return;
    const x: number = dx / deep;
    const y: number = dy / deep;
    const z: number = dz / deep;
    const share: number = wx * x + wy * y + wz * z;
    const across: number = Math.sqrt(Math.max(0, 1 - share * share));
    if (across < STRAIGHT) {
      if (share > 0) return;
      // Straight in has no unique turning plane. Pick a perpendicular.
      const first: boolean = Math.abs(x) < Math.abs(y);
      wx = first ? 0 : -z;
      wy = first ? -z : 0;
      wz = first ? y : x;
      const norm: number = AutoMovieGeometryMath.hypot(wx, wy, wz);
      wx /= norm;
      wy /= norm;
      wz /= norm;
    } else {
      wx = (wx - share * x) / across;
      wy = (wy - share * y) / across;
      wz = (wz - share * z) / across;
    }
    const wanted: number = Math.min(1, share + deep / step);
    const beside: number = Math.sqrt(1 - wanted * wanted);
    wx = beside * wx + wanted * x;
    wy = beside * wy + wanted * y;
    wz = beside * wz + wanted * z;
    path[at] = px + step * wx;
    path[at + 1] = py + step * wy;
    path[at + 2] = pz + step * wz;
  }
}

/** Depth that counts as outside, a hundredth of a millimetre, metres. */
const NEAR: number = 0.00001;

/** Sine of an angle under which two directions are one. */
const STRAIGHT: number = 1e-6;

/** Ways out that are tried one after the other. */
const TURNS: number = 4;
