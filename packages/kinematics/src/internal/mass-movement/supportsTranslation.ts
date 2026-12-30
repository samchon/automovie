import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMotionSampling,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IMovementPart } from "../least-work/IMovementPart";
import { piecesDuring } from "../least-work/piecesDuring";
import type { IBearingReader } from "./IBearingReader";
import type { IMassPart } from "./IMassPart";

/**
 * Bound a rigid translation throughout one smooth part, including the short
 * steps used to recover acceleration. The only mass is on the root. With
 * constant attitude its offset is fixed and its own moment vanishes.
 *
 * @param moved An outside mover supplies the acceleration. Only weight remains.
 */
export function supportsTranslation(
  pieces: readonly IAutoMovieResolvedPieces[],
  mass: IMassPart,
  part: IMovementPart,
  centre: Vector,
  gravity: number,
  moved: boolean,
  contains: NonNullable<IBearingReader["containsTranslation"]>,
): boolean {
  const { start, end } = part;
  const own = piecesDuring(pieces, mass.body, part);
  if (!own || own.holder >= 0 || own.parted?.length || !own.place || !own.attitude) return false;
  const { place, attitude } = own;
  if (place.repeats || attitude.repeats) return false;
  const angle = Cubic.locateCurvePiece(attitude.times, start, "right");
  const path = Cubic.locateCurvePiece(place.times, start, "right");
  if (
    angle.outside || path.outside ||
    attitude.times[angle.piece + 1]! < end || place.times[path.piece + 1]! < end
  ) return false;
  for (let i = 0; i < 16; ++i)
    if (i % 4 && attitude.coefficients[16 * angle.piece + i] !== 0) return false;

  // stepBeside takes at least half a quarter-frame except when both
  // ends clip the stencil. Leave short or poorly resolved clocks alone.
  const grid = AutoMovieGeometryMotionSampling.FRAME_STEP / 4;
  const h = grid / 4;
  const duration = end - start;
  if (!(duration >= grid && Math.max(Math.abs(start), Math.abs(end)) * Number.EPSILON < grid / 64))
    return false;
  const time = end - place.times[path.piece]!;
  const offset = mass.at.position;
  const magnitude = 1 + Math.abs(offset.x) + Math.abs(offset.y) + Math.abs(offset.z);
  let across = 0, rise = 0, shear = 0, vertical = 0;
  for (let axis = 0; axis < 3; ++axis) {
    const at = 12 * path.piece + 4 * axis;
    const a = Math.abs(place.coefficients[at]!);
    const b = Math.abs(place.coefficients[at + 1]!);
    const c = Math.abs(place.coefficients[at + 2]!);
    const d = Math.abs(place.coefficients[at + 3]!);
    const speed = b + time * (2 * c + time * 3 * d);
    const scale = magnitude + a + time * (b + time * (c + time * d));
    // Horner evaluation, rotation of the offset and the centre sum. Leave
    // enough room for subtraction at both ends and either rate evaluation.
    const error = 256 * Number.EPSILON * (scale + speed * time);
    const travel = speed * duration + error;
    let bend = 0;
    if (!moved) {
      // Do not certify the rate-only branch of needsMassRates. Otherwise
      // cubic Hermite acceleration is exact before rounding. Its endpoint
      // weights have absolute sums 12/h² for places and 6/h for rates.
      if (!(scale + error < h * h / Math.sqrt(Number.EPSILON))) return false;
      bend = 2 * c + 6 * d * time +
        16 * (error / h + 256 * Number.EPSILON * speed) / h;
    }
    if (axis === 1) {
      rise = travel;
      vertical = bend;
    } else {
      across += travel;
      shear += bend;
    }
  }
  const outward = 1 + 128 * Number.EPSILON;
  const lift = gravity - outward * vertical;
  if (!(lift > gravity * 128 * Number.EPSILON)) return false;
  return contains(centre, across * outward, rise * outward, shear * outward / lift);
}
