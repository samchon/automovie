import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { resolveHumanRim } from "../skin-net/resolveHumanRim";
import { HUMAN_SURFACE_PARTS } from "../skin-rig/HUMAN_SURFACE_PARTS";
import { readHumanMouthRimSides } from "../skin-rig/readHumanMouthRimSides";
import type { IHumanLipWeight } from "./IHumanLipWeight";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import { listHumanLipRim } from "./listHumanLipRim";
import { placeHumanLips } from "./placeHumanLips";
import { wetHumanLips } from "./wetHumanLips";

/**
 * Read the vermilion of both lips at any point of one rest skin.
 *
 * It ends on the border that the surface names, and the weight blends over
 * `EDGE` on both sides. The border's two lines are closed at the corners of the
 * mouth. The distance is taken in the frontal plane, where the lines run, so it
 * is zero wherever the border crosses the skin.
 *
 * A surface that names no border grows the vermilion outward from the mouth
 * port's rim on each lip instead. A point takes the nearer rim polyline and its
 * Euclidean distance `d` to it. The admitted stomion-to-labiale height `H` of
 * that lip tapers to the corners as `H sqrt(1 - s^2)`, where `s` is the closest
 * rim point's lateral share of the half width. Weight is
 * `1 - smoothstep(h - EDGE, h + EDGE, d)`. The straight distance stands in for
 * the surface distance on the curved lip, and the taper replaces the actual
 * Cupid's bow.
 *
 * Behind the rim the vermilion goes on as the wet lip, whose colour runs into the
 * lining's over a few millimetres (`wetHumanLips`). Lips that stand a little apart
 * then show no edge between the two.
 *
 * @param skin The prepared rest generation.
 * @param positions Its flat rest positions, metres.
 * @param indices Its triangles.
 * @param inLining One per owner of the oral lining, which is no vermilion.
 * @returns The reader, or null without a border and a rim.
 */
export function prepareHumanLipWeight(
  skin: IHumanSkinAppearanceSkin,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  inLining: Uint8Array,
): IHumanLipWeight | null {
  const lay = (
    owners: Uint8Array,
    weigh: IHumanLipWeight["weigh"],
  ): IHumanLipWeight => {
    const wet: Float32Array = wetHumanLips(
      skin.coordinates,
      positions,
      indices,
      inLining,
    );
    // Extra samples on one wall must not pull the painted seam towards
    // that wall. Give both sides a vote at each common physical station.
    const net = skin.surfaceNet;
    const pair = net?.rims.lip;
    const rim: readonly number[] = net && pair && resolveHumanRim(net, "lip", positions.length / 3)
      ? [...pair[0], ...pair[1].subarray(1, -1)]
      : listHumanLipRim(skin.coordinates, indices, inLining);
    const heights: readonly [number, number] = [
      skin.mouth.upper / 1000,
      skin.mouth.lower / 1000,
    ];
    return {
      owners,
      wet,
      weigh,
      place: placeHumanLips(positions, rim, skin.mouth.vermilion, heights),
    };
  };
  if (skin.mouth.vermilion !== undefined)
    return lay(
      Uint8Array.from(skin.owners, (name: string): number => Number(HUMAN_SURFACE_PARTS.lips!.owners.includes(name))), weighBorder(skin.mouth.vermilion),
    );
  const weigh: IHumanLipWeight["weigh"] | null = weighRim(
    skin,
    positions,
    indices,
  );
  return weigh &&
    lay(inLining.map((lined: number): number => 1 - lined), weigh);
}

/**
 * ESTIMATE: half-width of the vermilion border's blend, metres. The border is a
 * line to the eye, and the spread of light beneath the skin softens it further.
 */
const EDGE: number = 0.00025;

/** Weigh by the signed frontal distance to the closed border, whose points are in millimetres. */
function weighBorder(
  { upper, lower }: NonNullable<IHumanSkinAppearanceSkin["mouth"]["vermilion"]>,
): IHumanLipWeight["weigh"] {
  const loop: readonly AutoMovieVector3Tuple[] = [
    ...upper,
    ...[...lower].reverse(),
  ];
  const segCount: number = loop.length;
  const pyArr: Float64Array = new Float64Array(segCount);
  const pzArr: Float64Array = new Float64Array(segCount);
  const dyArr: Float64Array = new Float64Array(segCount);
  const dzArr: Float64Array = new Float64Array(segCount);
  const invSpanArr: Float64Array = new Float64Array(segCount);
  let [minY, maxY, minZ, maxZ]: [number, number, number, number] = [Infinity, -Infinity, Infinity, -Infinity];
  let prev: AutoMovieVector3Tuple = loop[segCount - 1]!;
  for (let i: number = 0; i < segCount; ++i) {
    const curr: AutoMovieVector3Tuple = loop[i]!;
    const py: number = prev[1];
    const pz: number = prev[2];
    const qy: number = curr[1];
    const qz: number = curr[2];
    if (qy < minY) minY = qy;
    if (qy > maxY) maxY = qy;
    if (qz < minZ) minZ = qz;
    if (qz > maxZ) maxZ = qz;
    const dy: number = qy - py;
    const dz: number = qz - pz;
    const span: number = dy * dy + dz * dz;
    pyArr[i] = py;
    pzArr[i] = pz;
    dyArr[i] = dy;
    dzArr[i] = dz;
    invSpanArr[i] = span === 0 ? 0 : 1 / span;
    prev = curr;
  }
  const edgeMm: number = 1000 * EDGE;
  const lowY: number = minY - edgeMm;
  const highY: number = maxY + edgeMm;
  const lowZ: number = minZ - edgeMm;
  const highZ: number = maxZ + edgeMm;
  return (_x: number, y: number, z: number): number => {
    const up: number = 1000 * y;
    const right: number = 1000 * z;
    if (up < lowY || up > highY || right < lowZ || right > highZ) return 0;
    let square: number = Infinity;
    let inside: boolean = false;
    for (let i: number = 0; i < segCount; ++i) {
      const py: number = pyArr[i]!;
      const pz: number = pzArr[i]!;
      const dy: number = dyArr[i]!;
      const dz: number = dzArr[i]!;
      const invSpan: number = invSpanArr[i]!;
      const t: number = invSpan === 0
        ? 0
        : Math.max(0, Math.min(1, ((up - py) * dy + (right - pz) * dz) * invSpan));
      const ey: number = up - py - t * dy;
      const ez: number = right - pz - t * dz;
      const dSq: number = ey * ey + ez * ez;
      if (dSq < square) square = dSq;
      const qz: number = pz + dz;
      if (pz > right !== qz > right && up < py + ((right - pz) / dz) * dy)
        inside = !inside;
    }
    const distance: number = Math.sqrt(square) / 1000;
    return AutoMovieGeometryUnitStepOperations.smoothstepBetween(
      -EDGE,
      EDGE,
      inside ? distance : -distance,
    );
  };
}

/** Weigh by the distance to the rim of the mouth port, or null without a rim. */
function weighRim(
  skin: IHumanSkinAppearanceSkin,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): IHumanLipWeight["weigh"] | null {
  const sides: Int8Array = readHumanMouthRimSides(
    Array.isArray(indices)
      ? (indices as readonly number[])
      : Array.from(indices),
    skin.coordinates,
    skin.owners,
    positions,
    undefined,
    skin.surfaceNet,
  );
  const upper: number[] = [];
  const lower: number[] = [];
  for (let v: number = 0; v < sides.length; ++v)
    if (sides[v] !== 0) (sides[v] === 1 ? upper : lower).push(v);
  if (upper.length === 0 || lower.length === 0) return null;
  function z(v: number): number {
    return positions[3 * v + 2]!;
  }
  for (const edge of [upper, lower])
    edge.sort((a: number, b: number): number => z(a) - z(b));
  // Both lips close at the shared corners.
  for (const [from, to] of [
    [upper, lower],
    [lower, upper],
  ] as const) {
    if (z(from[0]!) < z(to[0]!)) to.unshift(from[0]!);
    if (z(from.at(-1)!) > z(to.at(-1)!)) to.push(from.at(-1)!);
  }
  const left: number = z(upper[0]!);
  const right: number = z(upper.at(-1)!);
  const centre: number = (left + right) / 2;
  const half: number = (right - left) / 2;
  if (half <= 0) return null;
  const heights0: number = skin.mouth.upper / 1000;
  const heights1: number = skin.mouth.lower / 1000;
  const reach: number = Math.max(heights0, heights1) + EDGE;
  let lowX: number = Infinity;
  let lowY: number = Infinity;
  let lowZ: number = Infinity;
  let highX: number = -Infinity;
  let highY: number = -Infinity;
  let highZ: number = -Infinity;
  for (const rim of [upper, lower]) {
    for (let i: number = 0; i < rim.length; ++i) {
      const p3: number = 3 * rim[i]!;
      const x: number = positions[p3]!;
      const y: number = positions[p3 + 1]!;
      const pz: number = positions[p3 + 2]!;
      if (x - reach < lowX) lowX = x - reach;
      if (y - reach < lowY) lowY = y - reach;
      if (pz - reach < lowZ) lowZ = pz - reach;
      if (x + reach > highX) highX = x + reach;
      if (y + reach > highY) highY = y + reach;
      if (pz + reach > highZ) highZ = pz + reach;
    }
  }
  const upperCoords: Float64Array = packRim(upper, positions);
  const lowerCoords: Float64Array = packRim(lower, positions);
  let nearDistSq: number = Infinity;
  let nearPlace: number = 0;
  // Squared distance to a rim polyline and the lateral place of the closest point.
  function measureRim(
    coords: Float64Array,
    px: number,
    py: number,
    pz: number,
  ): void {
    let best: number = Infinity;
    let place: number = 0;
    const count: number = coords.length / 3;
    for (let i: number = 0; i < count; ++i) {
      const a: number = 3 * i;
      const b: number = i + 1 < count ? a + 3 : a;
      const ax: number = coords[a]!;
      const ay: number = coords[a + 1]!;
      const az: number = coords[a + 2]!;
      const dx: number = coords[b]! - ax;
      const dy: number = coords[b + 1]! - ay;
      const dz: number = coords[b + 2]! - az;
      const span: number = dx * dx + dy * dy + dz * dz;
      let t: number = 0;
      if (span > 0) {
        const along: number = (px - ax) * dx + (py - ay) * dy + (pz - az) * dz;
        t = Math.max(0, Math.min(1, along / span));
      }
      const ex: number = px - (ax + t * dx);
      const ey: number = py - (ay + t * dy);
      const ez: number = pz - (az + t * dz);
      const distance: number = ex * ex + ey * ey + ez * ez;
      if (distance < best) {
        best = distance;
        place = az + t * dz;
      }
    }
    nearDistSq = best;
    nearPlace = place;
  }
  const invHalf: number = 1 / half;
  return (px: number, py: number, pz: number): number => {
    if (
      px < lowX ||
      px > highX ||
      py < lowY ||
      py > highY ||
      pz < lowZ ||
      pz > highZ
    )
      return 0;
    measureRim(upperCoords, px, py, pz);
    const topDistSq: number = nearDistSq;
    const topPlace: number = nearPlace;
    measureRim(lowerCoords, px, py, pz);
    const useTop: boolean = topDistSq <= nearDistSq;
    const distance: number = Math.sqrt(useTop ? topDistSq : nearDistSq);
    const place: number = useTop ? topPlace : nearPlace;
    const share: number = (place - centre) * invHalf;
    const height: number = (useTop ? heights0 : heights1) *
      Math.sqrt(Math.max(0, 1 - share * share));
    return 1 -
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(height - EDGE, height + EDGE, distance);
  };
}

function packRim(
  rim: readonly number[],
  positions: ArrayLike<number>,
): Float64Array {
  const packed: Float64Array = new Float64Array(3 * rim.length);
  for (let i: number = 0; i < rim.length; ++i) {
    const src: number = 3 * rim[i]!;
    const dst: number = 3 * i;
    packed[dst] = positions[src]!;
    packed[dst + 1] = positions[src + 1]!;
    packed[dst + 2] = positions[src + 2]!;
  }
  return packed;
}
