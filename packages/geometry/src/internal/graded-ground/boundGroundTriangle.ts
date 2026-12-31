import type { IAutoMovieHeightRule } from "@automovie/interface";

import type * as AutoMovieGeometryGradedGroundOperations from "../../operations/AutoMovieGeometryGradedGroundOperations";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { groundClipDistance } from "./groundClipDistance";
import { subtractBed } from "./subtractBed";

/**
 * The most by which a flat right triangle can miss the ground, metres.
 *
 * Every point of the ground in the triangle belongs to the relief, a cut or a
 * fill. With `V` the corners, `t` a point's weights and `R` the radius of the
 * circle about the triangle, the sum of `t |P - V|^2` is at most `R^2`.
 *
 * - One piece whose climb changes by at most `M` for each metre misses its flat
 *   triangle by at most `M R^2 / 2`, the interpolation bound of Waldron 1998,
 *   "The error in linear interpolation at the vertices of a simplex".
 * - Several pieces whose climbs all stay within `r` of one climb miss it by at
 *   most `r R`, because less that climb the ground changes by at most `r` for
 *   each metre.
 *
 * The bounds hold for any division of the triangle too, and inside a bed the
 * ground is flat.
 *
 * @param corners The triangle's corners as `x` and `z`, its long side first.
 * @param among Beds to ask, in declared order. A bed that cannot reach a
 *   triangle cannot reach a part of it, so a half is asked about the beds that
 *   reached its whole.
 * @param reached Receives the beds of `among` that can reach this triangle.
 */
export function boundGroundTriangle(
  ground: IGradedGround,
  corners: readonly number[],
  clip: number = groundClipDistance(ground.extent),
  among: readonly IGroundBed[] = ground.beds,
  reached?: IGroundBed[],
): number {
  const x: number = (corners[0]! + corners[2]!) / 2;
  const z: number = (corners[1]! + corners[3]!) / 2;
  const radius: number = hypotBinary64(corners[0]! - x, corners[1]! - z);
  const bend: number = ground.relief.bend?.(corners, radius) ?? ground.relief.curvature * radius;
  if (!ground.borderError && among.length === 0) return (bend * radius) / 2;

  const relief: IGroundSlope = ground.relief.at(x, z);
  // Heights each piece can take in the triangle, from its climb.
  const rise: number = (hypotBinary64(relief.x, relief.z) + bend / 2) * radius;
  const lowest: number = relief.value - rise;
  const highest: number = relief.value + rise;
  const beds: IGroundBed[] = [];
  for (const bed of among) {
    const { reach, margin, cut, fill } = bed;
    const away: number =
      hypotBinary64(x - reach.x, z - reach.z) - reach.radius - radius - margin;
    if (
      away <= 0 ||
      reach.lowest + cut.rate * away <= highest ||
      reach.highest - fill.rate * away >= lowest
    ) {
      beds.push(bed);
      reached?.push(bed);
    }
  }
  const border = ground.borderError?.(corners, radius,
    beds.reduce((rate, bed) => Math.max(rate, bed.cut.rate, bed.fill.rate),
      hypotBinary64(relief.x, relief.z) + bend), relief.value) ?? 0;
  if (beds.length === 0) return (bend * radius) / 2 + border;
  let open: readonly (readonly IAutoMovieHeightRule.IBedCorner[])[] = [
    [
      { x: corners[0]!, z: corners[1]! },
      { x: corners[2]!, z: corners[3]! },
      { x: corners[4]!, z: corners[5]! },
    ],
  ];
  const distances: number[] = new Array<number>(beds.length);
  for (let i: number = 0; i < beds.length; ++i) {
    const bed: IGroundBed = beds[i]!;
    const dist: number = bed.distance(x, z);
    distances[i] = dist;
    if (dist < radius)
      open = open.flatMap(
        (
          part: readonly IAutoMovieHeightRule.IBedCorner[],
        ): readonly (readonly IAutoMovieHeightRule.IBedCorner[])[] =>
          subtractBed(part, bed.polygon, clip, bed.edges).outside,
      );
  }
  if (open.length === 0) return border;

  const cuts: IGroundSlope[] = new Array<IGroundSlope>(beds.length);
  const fills: IGroundSlope[] = new Array<IGroundSlope>(beds.length);
  let cutUnder: number = Infinity;
  let fillOver: number = -Infinity;
  for (let i: number = 0; i < beds.length; ++i) {
    const bed: IGroundBed = beds[i]!;
    const cutSlope: IGroundSlope = bed.cut.at(x, z);
    const fillSlope: IGroundSlope = bed.fill.at(x, z);
    cuts[i] = cutSlope;
    fills[i] = fillSlope;
    cutUnder = Math.min(cutUnder, cutSlope.value + bed.cut.rate * radius);
    fillOver = Math.max(fillOver, fillSlope.value - bed.fill.rate * radius);
  }
  const pieces: IGroundPiece[] = [];
  if (lowest <= cutUnder && highest >= fillOver)
    pieces.push({ x: relief.x, z: relief.z, spread: bend, smooth: true });
  const cutCap: number = Math.min(cutUnder, highest);
  const fillFloor: number = Math.max(fillOver, lowest);
  for (let i: number = 0; i < beds.length; ++i) {
    const bed: IGroundBed = beds[i]!;
    const dist: number = distances[i]!;
    if (cuts[i]!.value - bed.cut.rate * radius <= cutCap)
      pieces.push(readPiece(bed, bed.cut, corners, radius, dist, cuts[i]!));
    if (fills[i]!.value + bed.fill.rate * radius >= fillFloor)
      pieces.push(readPiece(bed, bed.fill, corners, radius, dist, fills[i]!));
  }
  if (pieces.length === 1) {
    const { spread, smooth }: IGroundPiece = pieces[0]!;
    return border + (smooth ? (spread * radius) / 2 : spread * radius);
  }
  // The middle of the box about all climbs serves as the one climb.
  let minPX: number = Infinity;
  let maxPX: number = -Infinity;
  let minPZ: number = Infinity;
  let maxPZ: number = -Infinity;
  for (const piece of pieces) {
    minPX = Math.min(minPX, piece.x);
    maxPX = Math.max(maxPX, piece.x);
    minPZ = Math.min(minPZ, piece.z);
    maxPZ = Math.max(maxPZ, piece.z);
  }
  const middleX: number = (minPX + maxPX) / 2;
  const middleZ: number = (minPZ + maxPZ) / 2;
  let worst: number = -Infinity;
  for (const piece of pieces)
    worst = Math.max(
      worst,
      hypotBinary64(piece.x - middleX, piece.z - middleZ) + piece.spread,
    );
  return radius * worst + border;
}
type IBedVerge = AutoMovieGeometryGradedGroundOperations.IBedVerge;
type IGradedGround = AutoMovieGeometryGradedGroundOperations.IGradedGround;
type IGroundBed = AutoMovieGeometryGradedGroundOperations.IGroundBed;

type IGroundSlope = AutoMovieGeometryGradedGroundOperations.IGroundSlope;

/** What the ground can follow inside one triangle. */
interface IGroundPiece {
  /** Its climb at the middle of the long side. */
  readonly x: number;
  readonly z: number;

  /** How far its climb can lie from that one inside the triangle. */
  readonly spread: number;

  /** Whether the spread comes from a steady change of climb, without a bend. */
  readonly smooth: boolean;
}

/**
 * A verge over one triangle. It is a plane, or a cone about a corner whose climb
 * turns by at most `rate / distance` for each metre, or it meets the margin, where
 * only its rate is known.
 */
function readPiece(
  bed: IGroundBed,
  verge: IBedVerge,
  corners: readonly number[],
  radius: number,
  distance: number,
  slope: IGroundSlope,
): IGroundPiece {
  const flat: IGroundSlope | null = verge.plane(corners);
  if (flat !== null) return { x: flat.x, z: flat.z, spread: 0, smooth: true };
  if (distance + radius <= bed.margin)
    return { x: 0, z: 0, spread: 0, smooth: true };
  const near: number = distance - radius;
  if (near <= bed.margin || radius >= near)
    return { x: 0, z: 0, spread: verge.rate, smooth: false };
  return {
    x: slope.x,
    z: slope.z,
    spread: (verge.rate * radius) / near,
    smooth: true,
  };
}
