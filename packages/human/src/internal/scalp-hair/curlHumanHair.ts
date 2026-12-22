import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import { clearHumanHairStep } from "./clearHumanHairStep";
import { transportHumanHairSide } from "./transportHumanHairSide";

/**
 * Wind one combed guide into the helix of its curl class.
 *
 * Ported from the curl of `generate_procedural_groom`
 * (src/charbaby/hair/procedural_corpus.py at 047e164d, MIT, Copyright (c) 2026
 * charbaby contributors): the helix turns in the plane across each segment,
 * from a zero root displacement that eases in over the first quarter, and every
 * wound point inside the head's shell moves out along its ray from the centre.
 * A segment that would still cross the skin, as at an ear, turns outside it.
 *
 * The source sets the plane by the last segment and picks its first axis from a
 * fixed direction, or from another where the two nearly align. The helix jumps
 * at that switch and where the hair lands on the head, which folded 1,016 times
 * over the 1,601 wavy guides of a 100 mm crop. Here the plane follows the mean
 * of the two directions at each point, as `make_sections` in any-hair's
 * native/src/card_geometry.cpp at 9279ff132f (Apache-2.0, Copyright 2026
 * baitouwuya) does, and the smallest turn carries the first axis along the hair.
 *
 * @param cranium Head the guide stays outside.
 * @param points Combed axis, three numbers per point, metres.
 * @param helix Class helix.
 * @param phase Turn at the root, radians.
 * @param total Length of axis whose first quarter eases the helix in, metres.
 * @param normal Unit outward skin normal at the root, which the first step leaves
 *   along.
 * @returns Wound points from root to tip, three numbers each.
 */
export function curlHumanHair(
  cranium: IHumanHairCranium,
  points: readonly number[],
  helix: IHumanHairHelix,
  phase: number,
  total: number,
  normal?: AutoMovieVector3Tuple,
): number[] {
  const gap: number = 0.025 * cranium.breadth;
  const cx: number = cranium.centre[0];
  const cy: number = cranium.centre[1];
  const cz: number = cranium.centre[2];
  const count: number = points.length / 3;
  const p0x: number = points[0]!;
  const p0y: number = points[1]!;
  const p0z: number = points[2]!;
  const result: number[] = [p0x, p0y, p0z];
  let last: AutoMovieVector3Tuple = [p0x, p0y, p0z];
  let arc: number = 0;
  let heading: AutoMovieVector3Tuple | undefined;
  let across: AutoMovieVector3Tuple = [0, 0, 0];
  const twoPiOverPitch: number = (2 * Math.PI) / helix.pitch;
  const invTotal: number = 4 / total;
  for (let k: number = 1; k < count; ++k) {
    const i: number = 3 * k;
    const px: number = points[i]!;
    const py: number = points[i + 1]!;
    const pz: number = points[i + 2]!;
    const sx: number = px - points[i - 3]!;
    const sy: number = py - points[i - 2]!;
    const sz: number = pz - points[i - 1]!;
    const segLen: number = Math.hypot(sx, sy, sz);
    if (segLen === 0) throw new Error("A combed guide repeats a point.");
    const cux: number = sx / segLen;
    const cuy: number = sy / segLen;
    const cuz: number = sz / segLen;
    let gux: number = cux;
    let guy: number = cuy;
    let guz: number = cuz;
    if (i + 3 < points.length) {
      const gx: number = points[i + 3]! - px;
      const gy: number = points[i + 4]! - py;
      const gz: number = points[i + 5]! - pz;
      const gLen: number = Math.hypot(gx, gy, gz);
      if (gLen === 0) throw new Error("A combed guide has no direction.");
      gux = gx / gLen;
      guy = gy / gLen;
      guz = gz / gLen;
    }
    const ax: number = cux + gux;
    const ay: number = cuy + guy;
    const az: number = cuz + guz;
    const aLen: number = Math.hypot(ax, ay, az);
    if (aLen === 0) throw new Error("A combed guide has no direction.");
    const axis: AutoMovieVector3Tuple = [ax / aLen, ay / aLen, az / aLen];
    const carried: AutoMovieVector3Tuple | null = heading === undefined
      ? Vector.unit(Vector.cross(axis, Math.abs(axis[0]) > 0.85 ? [0, 0, 1] : [1, 0, 0]))
      : transportHumanHairSide(across, heading, axis);
    if (carried === null) throw new Error("A combed guide turns straight back.");
    across = carried;
    heading = axis;
    arc += segLen;
    const rise: number = Math.min(1, arc * invTotal);
    const radius: number = helix.radius * rise * rise * (3 - 2 * rise);
    const angle: number = arc * twoPiOverPitch + phase;
    const rCos: number = radius * Math.cos(angle);
    const rSin: number = radius * Math.sin(angle);
    const bx: number = axis[1] * across[2] - axis[2] * across[1];
    const by: number = axis[2] * across[0] - axis[0] * across[2];
    const bz: number = axis[0] * across[1] - axis[1] * across[0];
    let wx: number = px + rCos * across[0] + rSin * bx;
    let wy: number = py + rCos * across[1] + rSin * by;
    let wz: number = pz + rCos * across[2] + rSin * bz;
    // Move a point inside the shell out along its ray from the head's centre.
    const rx: number = wx - cx;
    const ry: number = wy - cy;
    const rz: number = wz - cz;
    const rLen: number = Math.hypot(rx, ry, rz);
    if (rLen > 0) {
      const ox: number = rx / rLen;
      const oy: number = ry / rLen;
      const oz: number = rz / rLen;
      const skin: number | null = cranium.radius([ox, oy, oz]);
      if (skin !== null && rLen < skin + gap) {
        const push: number = skin + gap;
        wx = cx + push * ox;
        wy = cy + push * oy;
        wz = cz + push * oz;
      }
    }
    const wound: AutoMovieVector3Tuple = [wx, wy, wz];
    const stepLen: number = Math.hypot(wx - last[0], wy - last[1], wz - last[2]);
    last = clearHumanHairStep(cranium, last, wound, stepLen, gap, null, k === 1 ? normal : undefined);
    result.push(last[0], last[1], last[2]);
  }
  return result;
}
