import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanFoldedLimb } from "./IHumanFoldedLimb";

/** Sections along the contact that tell how far a limb is pressed. */
const SECTIONS: number = 8;
/** Own: a point goes back by at most this times its own way from the hinge, so the skin at the sides of the joint stays. */
const FREE: number = 2;
/** Least share of a way along the normal that leads into the section. The limbs meet above twice 30 degrees of bend. */
const LEAN: number = 0.5;
/** Flesh goes aside up to half a round section. What is pressed beyond it goes along the limb. */
const HALF: number = Math.PI / 2;

/**
 * Press one limb flat where a hinge folds it onto the other one.
 *
 * Both limbs meet at the plane that halves the angle of the hinge. Compression
 * tapers across its boundary. A round section broadens to preserve its girth.
 *
 * @param points Points of the limb in the pose, three numbers each.
 * @param stays How far each point has to stay on its own side of the plane.
 * @param original The same points in the rest pose.
 * @returns The shift of each point, or null where nothing is pressed.
 */
export function pressHumanLimb(
  points: Float64Array,
  { joint, axis, along, inward, normal, restAlong }: IHumanFoldedLimb,
  stays: Float64Array,
  original: Float64Array,
): Float64Array | null {
  const count: number = stays.length;
  const depths: Float64Array = new Float64Array(count);
  const stations: Float64Array = new Float64Array(count);
  const sides: Float64Array = new Float64Array(count);
  const heights: Float64Array = new Float64Array(count);
  const lean: number = Math.max(LEAN, -AutoMovieGeometrySolidVector.dot(normal, inward));
  const slope: number = AutoMovieGeometrySolidVector.dot(along, normal);
  const across: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(axis, normal);
  /** Along the plane, from the hinge to where the limbs meet. */
  const open: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.dot(across, AutoMovieGeometrySolidVector.add(inward, along)) < 0
    ? AutoMovieGeometrySolidVector.scale(across, -1)
    : across;
  const jx: number = joint[0];
  const jy: number = joint[1];
  const jz: number = joint[2];
  const alongX: number = along[0];
  const alongY: number = along[1];
  const alongZ: number = along[2];
  const axisX: number = axis[0];
  const axisY: number = axis[1];
  const axisZ: number = axis[2];
  const inX: number = inward[0];
  const inY: number = inward[1];
  const inZ: number = inward[2];
  const normX: number = normal[0];
  const normY: number = normal[1];
  const normZ: number = normal[2];
  const openX: number = open[0];
  const openY: number = open[1];
  const openZ: number = open[2];
  let least: number = Infinity;
  let most: number = -Infinity;
  let maxStation: number = -Infinity;
  let deepest: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const o: number = 3 * i;
    const wx: number = points[o]! - jx;
    const wy: number = points[o + 1]! - jy;
    const wz: number = points[o + 2]! - jz;
    const station: number = wx * alongX + wy * alongY + wz * alongZ;
    stations[i] = station;
    if (station > maxStation) maxStation = station;
    sides[i] = wx * axisX + wy * axisY + wz * axisZ;
    heights[i] = wx * inX + wy * inY + wz * inZ;
    const d1: number = stays[i]! - (wx * normX + wy * normY + wz * normZ);
    const d2: number = FREE * (wx * openX + wy * openY + wz * openZ);
    const depth: number = d1 < d2 ? d1 : d2;
    depths[i] = depth;
    if (depth <= 0) continue;
    if (depth > deepest) deepest = depth;
    if (station < least) least = station;
    // The contact goes on to where the limb comes out of the plane, which may lie between two rows of points.
    const reach: number = station + depth / slope;
    if (reach > most) most = reach;
  }
  if (maxStation < most) most = maxStation;
  if (most <= least) return null;

  const width: number = (most - least) / SECTIONS;
  const invWidth: number = 1 / width;
  const bLow: Float64Array = new Float64Array(SECTIONS).fill(Infinity);
  const bHigh: Float64Array = new Float64Array(SECTIONS).fill(-Infinity);
  const bTop: Float64Array = new Float64Array(SECTIONS).fill(-Infinity);
  const bDepth: Float64Array = new Float64Array(SECTIONS);
  for (let i: number = 0; i < count; ++i) {
    const st: number = stations[i]!;
    if (st < least || st > most) continue;
    let k: number = Math.floor((st - least) * invWidth);
    if (k >= SECTIONS) k = SECTIONS - 1;
    const sd: number = sides[i]!;
    const ht: number = heights[i]!;
    if (sd < bLow[k]!) bLow[k] = sd;
    if (sd > bHigh[k]!) bHigh[k] = sd;
    if (ht > bTop[k]!) bTop[k] = ht;
    // Along the limb it comes out of the plane, so the depth is read at the middle of the section.
    const d: number = depths[i]!;
    if (d > 0) {
      const midDepth: number = d + (st - least - (k + 0.5) * width) * slope;
      if (midDepth > bDepth[k]!) bDepth[k] = midDepth;
    }
  }
  const secCountMax: number = SECTIONS + 2;
  const secStation: Float64Array = new Float64Array(secCountMax);
  const secMiddle: Float64Array = new Float64Array(secCountMax);
  const secHeight: Float64Array = new Float64Array(secCountMax);
  const secRadius: Float64Array = new Float64Array(secCountMax);
  const secFlat: Float64Array = new Float64Array(secCountMax);
  const secWider: Float64Array = new Float64Array(secCountMax);
  let pressedCount: number = 0;
  for (let k: number = 0; k < SECTIONS; ++k) {
    const low: number = bLow[k]!;
    const high: number = bHigh[k]!;
    const radius: number = (high - low) * 0.5;
    if (radius <= 0) continue;
    const flat: number = AutoMovieGeometryMath.acos(
      Math.max(-1, 1 - bDepth[k]! / lean / radius),
    );
    const idx: number = pressedCount + 1;
    secStation[idx] = least + (k + 0.5) * width;
    secMiddle[idx] = (low + high) * 0.5;
    secHeight[idx] = bTop[k]! - radius;
    secRadius[idx] = radius;
    secFlat[idx] = flat;
    secWider[idx] = widen(flat < HALF ? flat : HALF);
    ++pressedCount;
  }
  if (pressedCount === 0) return null;
  // The contact runs out at both ends.
  secStation[0] = least - width * 0.5;
  secMiddle[0] = secMiddle[1]!;
  secHeight[0] = secHeight[1]!;
  secRadius[0] = secRadius[1]!;
  secFlat[0] = 0;
  secWider[0] = 0;
  const lastIdx: number = pressedCount + 1;
  secStation[lastIdx] = most + width * 0.5;
  secMiddle[lastIdx] = secMiddle[pressedCount]!;
  secHeight[lastIdx] = secHeight[pressedCount]!;
  secRadius[lastIdx] = secRadius[pressedCount]!;
  secFlat[lastIdx] = 0;
  secWider[lastIdx] = 0;
  const secCount: number = pressedCount + 2;
  const firstSt: number = secStation[0]!;
  const lastSt: number = secStation[lastIdx]!;

  const shifts: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    const station: number = stations[i]!;
    // At the hinge a hard projection collapses rows that the blend has
    // already brought together. Round the transition over their axial
    // slip, bounded by the deepest indentation. Rigid sections have no
    // slip, so the flat whose girth we preserve below is unchanged.
    const signed: number = depths[i]!;
    let depth: number = Math.max(0, signed);
    if (Math.abs(signed) < deepest) {
      const j: number = 3 * i;
      const atRest: number =
        (original[j]! - jx) * restAlong[0] +
        (original[j + 1]! - jy) * restAlong[1] +
        (original[j + 2]! - jz) * restAlong[2];
      const band: number = Math.min(deepest, 0.5 * Math.abs(station - atRest));
      if (Math.abs(signed) < band) {
        // Integrating a linear ramp from -band to band never reduces the
        // required clearance. Keep the free side of the hinge fixed.
        const reach: number = FREE * (
          (points[j]! - jx) * openX +
          (points[j + 1]! - jy) * openY +
          (points[j + 2]! - jz) * openZ
        );
        const span: number = band + signed;
        depth = Math.min(Math.max(0, reach), span * span / (4 * band));
      }
    }
    let aside: number = 0;
    if (station >= firstSt && station < lastSt) {
      let next: number = 1;
      while (next < secCount && secStation[next]! <= station) ++next;
      if (next > 0 && next < secCount) {
        const prev: number = next - 1;
        const sa: number = secStation[prev]!;
        const t: number = (station - sa) / (secStation[next]! - sa);
        const middle: number = secMiddle[prev]! + t * (secMiddle[next]! - secMiddle[prev]!);
        const height: number = secHeight[prev]! + t * (secHeight[next]! - secHeight[prev]!);
        const radius: number = secRadius[prev]! + t * (secRadius[next]! - secRadius[prev]!);
        const flat: number = secFlat[prev]! + t * (secFlat[next]! - secFlat[prev]!);
        const wider: number = secWider[prev]! + t * (secWider[next]! - secWider[prev]!);
        const side: number = sides[i]! - middle;
        const turn: number = AutoMovieGeometryMath.atan2(
          side,
          heights[i]! - height,
        );
        aside = wider * side;
        if (Math.abs(turn) < flat)
          aside +=
            radius * ((turn / flat) * AutoMovieGeometryMath.sin(flat) -
            AutoMovieGeometryMath.sin(turn));
      }
    }
    const o: number = 3 * i;
    shifts[o] = depth * normX + aside * axisX;
    shifts[o + 1] = depth * normY + aside * axisY;
    shifts[o + 2] = depth * normZ + aside * axisZ;
  }
  return shifts;
}

/** Share by which a round section grows broader, so that its girth stays when it is cut flat over this angle to each side. */
function widen(flat: number): number {
  const [sine, cosine]: [number, number] = [
    AutoMovieGeometryMath.sin(flat),
    AutoMovieGeometryMath.cos(flat),
  ];
  return 2 * (flat - sine) / (2 * sine + Math.PI - flat - sine * cosine);
}
