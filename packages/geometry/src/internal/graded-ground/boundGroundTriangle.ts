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
 */
export function boundGroundTriangle(
  ground: IGradedGround,
  corners: readonly number[],
): number {
  const x: number = (corners[0]! + corners[2]!) / 2;
  const z: number = (corners[1]! + corners[3]!) / 2;
  const radius: number = hypotBinary64(corners[0]! - x, corners[1]! - z);
  const relief: IGroundSlope = ground.relief.at(x, z);
  const bend: number = ground.relief.curvature * radius;
  if (ground.beds.length === 0) return (bend * radius) / 2;

  // Heights each piece can take in the triangle, from its climb.
  const rise: number = (hypotBinary64(relief.x, relief.z) + bend / 2) * radius;
  const lowest: number = relief.value - rise;
  const highest: number = relief.value + rise;
  const beds: readonly IGroundBed[] = ground.beds.filter(
    ({ reach, margin, cut, fill }: IGroundBed): boolean => {
      const away: number =
        hypotBinary64(x - reach.x, z - reach.z) - reach.radius - radius - margin;
      return (
        away <= 0 ||
        reach.lowest + cut.rate * away <= highest ||
        reach.highest - fill.rate * away >= lowest
      );
    },
  );
  if (beds.length === 0) return (bend * radius) / 2;
  let open: readonly (readonly IAutoMovieHeightRule.IBedCorner[])[] = [
    [
      { x: corners[0]!, z: corners[1]! },
      { x: corners[2]!, z: corners[3]! },
      { x: corners[4]!, z: corners[5]! },
    ],
  ];
  const clip: number = groundClipDistance(ground.extent);
  for (const bed of beds)
    if (bed.distance(x, z) < radius)
      open = open.flatMap(
        (
          part: readonly IAutoMovieHeightRule.IBedCorner[],
        ): readonly (readonly IAutoMovieHeightRule.IBedCorner[])[] =>
          subtractBed(part, bed.polygon, clip).outside,
      );
  if (open.length === 0) return 0;

  const cuts: readonly number[] = beds.map(
    ({ cut }: IGroundBed): number => cut.at(x, z).value,
  );
  const fills: readonly number[] = beds.map(
    ({ fill }: IGroundBed): number => fill.at(x, z).value,
  );
  const cutUnder: number = Math.min(
    ...beds.map(
      ({ cut }: IGroundBed, i: number): number => cuts[i]! + cut.rate * radius,
    ),
  );
  const fillOver: number = Math.max(
    ...beds.map(
      ({ fill }: IGroundBed, i: number): number =>
        fills[i]! - fill.rate * radius,
    ),
  );
  const pieces: IGroundPiece[] = [];
  if (lowest <= cutUnder && highest >= fillOver)
    pieces.push({ x: relief.x, z: relief.z, spread: bend, smooth: true });
  beds.forEach((bed: IGroundBed, i: number): void => {
    if (cuts[i]! - bed.cut.rate * radius <= Math.min(cutUnder, highest))
      pieces.push(readPiece(bed, bed.cut, corners, x, z, radius));
    if (fills[i]! + bed.fill.rate * radius >= Math.max(fillOver, lowest))
      pieces.push(readPiece(bed, bed.fill, corners, x, z, radius));
  });
  if (pieces.length === 1) {
    const { spread, smooth }: IGroundPiece = pieces[0]!;
    return smooth ? (spread * radius) / 2 : spread * radius;
  }
  // The middle of the box about all climbs serves as the one climb.
  const middleX: number = middle(
    pieces.map((piece: IGroundPiece): number => piece.x),
  );
  const middleZ: number = middle(
    pieces.map((piece: IGroundPiece): number => piece.z),
  );
  return (
    radius *
    Math.max(
      ...pieces.map(
        (piece: IGroundPiece): number =>
          hypotBinary64(piece.x - middleX, piece.z - middleZ) + piece.spread,
      ),
    )
  );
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
  x: number,
  z: number,
  radius: number,
): IGroundPiece {
  const flat: IGroundSlope | null = verge.plane(corners);
  if (flat !== null) return { x: flat.x, z: flat.z, spread: 0, smooth: true };
  const distance: number = bed.distance(x, z);
  if (distance + radius <= bed.margin)
    return { x: 0, z: 0, spread: 0, smooth: true };
  const near: number = distance - radius;
  if (near <= bed.margin || radius >= near)
    return { x: 0, z: 0, spread: verge.rate, smooth: false };
  const slope: IGroundSlope = verge.at(x, z);
  return {
    x: slope.x,
    z: slope.z,
    spread: (verge.rate * radius) / near,
    smooth: true,
  };
}

function middle(values: readonly number[]): number {
  return (Math.min(...values) + Math.max(...values)) / 2;
}
