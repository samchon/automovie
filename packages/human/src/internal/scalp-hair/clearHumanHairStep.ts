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
 *   Null where the caller has already moved the end out of the skin, so only
 *   the step to it is left to check.
 * @param incoming Direction to keep moving along, or the root's surface
 *   normal on a step leaving a facet.
 */
export function clearHumanHairStep(
  cranium: Pick<IHumanHairCranium, "centre" | "obstruct" | "radius">,
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
  length: number,
  gap: number,
  least: number | null = gap,
  incoming?: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const cx: number = cranium.centre[0];
  const cy: number = cranium.centre[1];
  const cz: number = cranium.centre[2];
  const fx: number = from[0];
  const fy: number = from[1];
  const fz: number = from[2];
  const sx: number = fx - cx;
  const sy: number = fy - cy;
  const sz: number = fz - cz;
  const distance: number = Math.hypot(sx, sy, sz);
  const hasUp: boolean = distance > 0;
  const upX: number = hasUp ? sx / distance : 0;
  const upY: number = hasUp ? sy / distance : 0;
  const upZ: number = hasUp ? sz / distance : 0;
  const foldLimit: number = length * HUMAN_HAIR_FOLD;
  let end: AutoMovieVector3Tuple = to;
  let shell: number = 0;
  // Distance the end stands at by construction, which rounding can miss.
  let reached: number = 0;
  for (let pass: number = 0; pass < PASSES; ++pass) {
    const exit: AutoMovieVector3Tuple | null = cranium.obstruct(from, end);
    if (exit !== null) {
      const ex: number = exit[0] - cx;
      const ey: number = exit[1] - cy;
      const ez: number = exit[2] - cz;
      const eLen: number = Math.hypot(ex, ey, ez);
      if (eLen === 0) break;
      // The step passes this place part way along, so it needs that part of
      // the gap there to keep the whole of it at its end.
      const part: number = Math.min(1, Math.hypot(exit[0] - fx, exit[1] - fy, exit[2] - fz) / length);
      const ax: number = exit[0] + (part * gap / eLen) * ex - fx;
      const ay: number = exit[1] + (part * gap / eLen) * ey - fy;
      const az: number = exit[2] + (part * gap / eLen) * ez - fz;
      const aLen: number = Math.hypot(ax, ay, az);
      // A step into its own root's facet comes out where it starts. What is
      // left between the two is rounding, which points nowhere.
      if (aLen <= ROUNDING) break;
      const scale: number = length / aLen;
      end = [fx + scale * ax, fy + scale * ay, fz + scale * az];
      reached = 0;
      continue;
    }
    const rx: number = end[0] - cx;
    const ry: number = end[1] - cy;
    const rz: number = end[2] - cz;
    const rLen: number = Math.hypot(rx, ry, rz);
    const margin: number | null = end === to ? least : gap;
    const skin: number | null = rLen > 0 && margin !== null
      ? cranium.radius([rx / rLen, ry / rLen, rz / rLen])
      : null;
    if (
      !hasUp ||
      skin === null ||
      margin === null ||
      Math.max(rLen, reached) >= skin + margin
    ) {
      if (
        incoming === undefined ||
        incoming[0] * (end[0] - fx) +
          incoming[1] * (end[1] - fy) +
          incoming[2] * (end[2] - fz) >
          foldLimit
      )
        return end;
      break;
    }
    shell = Math.max(shell, skin + gap);
    const rise: number = (shell * shell -
      distance * distance -
      length * length) /
      (2 * distance * length);
    if (rise >= 1) {
      end = [fx + length * upX, fy + length * upY, fz + length * upZ];
      break;
    }
    const dx: number = end[0] - fx;
    const dy: number = end[1] - fy;
    const dz: number = end[2] - fz;
    const dotUp: number = dx * upX + dy * upY + dz * upZ;
    let asideX: number = dx - dotUp * upX;
    let asideY: number = dy - dotUp * upY;
    let asideZ: number = dz - dotUp * upZ;
    let asideLen: number = Math.hypot(asideX, asideY, asideZ);
    if (asideLen === 0) {
      // A step straight in has no plane of its own.
      if (Math.abs(upX) > 0.85) {
        asideX = upY;
        asideY = -upX;
        asideZ = 0;
      } else {
        asideX = 0;
        asideY = upZ;
        asideZ = -upY;
      }
      asideLen = Math.hypot(asideX, asideY, asideZ);
      if (asideLen === 0) throw new Error("Cannot construct a hair step tangent");
    }
    const alongLen: number = length * rise;
    const lateralLen: number = (length * Math.sqrt(Math.max(0, 1 - rise * rise))) / asideLen;
    end = [
      fx + alongLen * upX + lateralLen * asideX,
      fy + alongLen * upY + lateralLen * asideY,
      fz + alongLen * upZ + lateralLen * asideZ,
    ];
    reached = shell;
  }
  // A radial push at the ear can run into the underside of the helix again.
  // Check the final chord too, including a step too short to reach its gap.
  if (!hasUp) return end;
  const open: boolean = cranium.obstruct(from, end) === null;
  if (
    open &&
    (incoming === undefined ||
      incoming[0] * (end[0] - fx) +
        incoming[1] * (end[1] - fy) +
        incoming[2] * (end[2] - fz) >
        foldLimit)
  )
    return end;
  return detour(
    cranium,
    from,
    [to[0] - fx, to[1] - fy, to[2] - fz],
    [upX, upY, upZ],
    length,
    gap,
    incoming,
  );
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
  const cx: number = cranium.centre[0];
  const cy: number = cranium.centre[1];
  const cz: number = cranium.centre[2];
  const fx: number = from[0];
  const fy: number = from[1];
  const fz: number = from[2];
  const axis: AutoMovieVector3Tuple = incoming ?? up;
  const ax: number = axis[0];
  const ay: number = axis[1];
  const az: number = axis[2];
  const ref: AutoMovieVector3Tuple = incoming === undefined ? aim : up;
  let sideX: number = ay * ref[2] - az * ref[1];
  let sideY: number = az * ref[0] - ax * ref[2];
  let sideZ: number = ax * ref[1] - ay * ref[0];
  let sideLen: number = Math.hypot(sideX, sideY, sideZ);
  if (sideLen === 0) {
    if (Math.abs(ax) > 0.85) {
      sideX = ay;
      sideY = -ax;
      sideZ = 0;
    } else {
      sideX = 0;
      sideY = az;
      sideZ = -ay;
    }
    sideLen = Math.hypot(sideX, sideY, sideZ);
    if (sideLen === 0) throw new Error("Cannot construct a hair step tangent");
  }
  sideX /= sideLen;
  sideY /= sideLen;
  sideZ /= sideLen;
  const fwdX: number = sideY * az - sideZ * ay;
  const fwdY: number = sideZ * ax - sideX * az;
  const fwdZ: number = sideX * ay - sideY * ax;
  const foldLimit: number = HUMAN_HAIR_FOLD * length;

  // Test the faces, edges and corners of a cube in the step's frame. Keep
  // the smallest turn reaching the gap, or the greatest attainable clearance
  // among these directions if the step cannot reach that far. Keep moving
  // forward along a straight guide even when trapped under the ear. Bisect
  // the last octant so a lateral step still advances along the guide.
  let best: AutoMovieVector3Tuple | null = null;
  let space: number = 0;
  let alignment: number = -Infinity;
  const yStart: number = incoming === undefined ? -1 : 0;
  for (let y: number = 1; y >= yStart; --y)
    for (let x: number = 1; x >= -1; --x)
      for (let zi: number = 0; zi < 3; ++zi) {
        const z: number = zi === 0 ? 0 : zi === 1 ? 1 : -1;
        if (x === 0 && y === 0 && z === 0) continue;
        const advance: number = incoming !== undefined && y === 0
          ? Math.hypot(x, z) * TAN_PI_8
          : y;
        const dx: number = x * fwdX + advance * ax + z * sideX;
        const dy: number = x * fwdY + advance * ay + z * sideY;
        const dz: number = x * fwdZ + advance * az + z * sideZ;
        const dLen: number = Math.hypot(dx, dy, dz);
        if (dLen === 0) continue;
        const alongX: number = dx / dLen;
        const alongY: number = dy / dLen;
        const alongZ: number = dz / dLen;
        const score: number = alongX * aim[0] + alongY * aim[1] + alongZ * aim[2];
        if (space === gap && score <= alignment) continue;
        const candidate: AutoMovieVector3Tuple = [alongX, alongY, alongZ];
        const available: number | null = clearance(candidate);
        if (available === null || available < space || (available === space && score <= alignment)) continue;
        best = candidate;
        space = available;
        alignment = score;
      }
  // A recess can have no forward exit. Clear the skin first and let the
  // length cut round the resulting turn, as it does with a wound guide.
  if (best === null && incoming !== undefined)
    return detour(cranium, from, aim, up, length, gap);
  if (best === null) throw new Error("No clear direction found for a hair step.");

  // The octant found stands up to 45 degrees off what is needed, which draws a
  // hook. Turn back toward the aim as far as that clearance allows.
  const aimLen: number = Math.hypot(aim[0], aim[1], aim[2]);
  let turned: AutoMovieVector3Tuple = best;
  if (aimLen > 0) {
    let blocked: number = 0;
    let free: number = 1;
    for (let step: number = 0; step < TURNS; ++step) {
      const t: number = (blocked + free) / 2;
      const x: number = (1 - t) * aim[0] / aimLen + t * best[0];
      const y: number = (1 - t) * aim[1] / aimLen + t * best[1];
      const z: number = (1 - t) * aim[2] / aimLen + t * best[2];
      const norm: number = Math.hypot(x, y, z);
      const direction: AutoMovieVector3Tuple | null = norm > 0 ? [x / norm, y / norm, z / norm] : null;
      if (direction !== null && (clearance(direction) ?? -Infinity) >= space) {
        free = t;
        turned = direction;
      } else blocked = t;
    }
  }
  return [fx + length * turned[0], fy + length * turned[1], fz + length * turned[2]];

  /** Distance a step along a unit direction keeps, at most the gap, or null if it cannot be taken. */
  function clearance(direction: AutoMovieVector3Tuple): number | null {
    if (
      incoming !== undefined &&
      length * (incoming[0] * direction[0] + incoming[1] * direction[1] + incoming[2] * direction[2]) <=
        foldLimit
    )
      return null;
    const end: AutoMovieVector3Tuple = [
      fx + length * direction[0], fy + length * direction[1], fz + length * direction[2],
    ];
    if (cranium.obstruct(from, end) !== null) return null;
    const rx: number = end[0] - cx;
    const ry: number = end[1] - cy;
    const rz: number = end[2] - cz;
    const rLen: number = Math.hypot(rx, ry, rz);
    if (rLen === 0) return null;
    return Math.min(gap, rLen - (cranium.radius([rx / rLen, ry / rLen, rz / rLen]) ?? 0));
  }
}

/** Passes of clearing one step, the fairing passes of the ported source. */
const PASSES: number = 4;

/** Rounding of a contact in figure metres, whose last binary place is 2e-16. */
const ROUNDING: number = 1e-12;

/** Halvings of the turn from the aim to a direction found, to within two degrees of a right angle. */
const TURNS: number = 6;

const TAN_PI_8: number = Math.tan(Math.PI / 8);
