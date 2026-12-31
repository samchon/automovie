import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { hasCurve } from "../staging-opening/hasCurve";
import type { ISampled } from "./ISampled";
import { piecesDuring } from "./piecesDuring";

/**
 * Prove a fixed translation window over an interval of one cubic in world axes. A
 * reading at its begin or before it on the same cubic supplies the constant offset
 * of the named frame from its root. Enclose all three errors together.
 *
 * @param first That reading.
 * @returns `false` where the errors together can reach the tolerance, so that a shorter
 *   interval may still hold. `null` where the form of the statement or of the motion
 *   lets this proof tell nothing of any interval on the cubic.
 */
export function rootWithin(
  { frames, statement }: IAutoMovieResolvedStatement,
  pieces: readonly IAutoMovieResolvedPieces[],
  part: IAutoMovieMotionInterval,
  first: ISampled,
): boolean | null {
  if (
    statement.type !== "goal" ||
    statement.aim.type !== "frame" ||
    hasCurve(statement.aim.hold)
  )
    return null;
  // A direction kept from this instant has no row here, but can have one later.
  if (
    Object.values(statement.aim.hold ?? {}).some((direction) => direction?.type === "kept")
  )
    return null;
  const [axes, target] = frames;
  if (
    axes?.type !== "fixed" ||
    axes.body !== -1 ||
    target?.type !== "fixed" ||
    target.link !== 0
  )
    return null;
  const { x, y, z, w } = axes.transform.rotation;
  if (x !== 0 || y !== 0 || z !== 0 || w !== 1) return null;
  const own = piecesDuring(pieces, target.body, part);
  if (
    !own ||
    own.holder >= 0 ||
    own.parted?.length ||
    !own.place ||
    !own.attitude
  )
    return null;
  const angle = pieceOf(own.attitude);
  const index = pieceOf(own.place);
  if (angle < 0 || index < 0) return null;
  for (let i = 0; i < 16; ++i)
    if (i % 4 && own.attitude.coefficients[16 * angle + i] !== 0) return null;
  const { times, coefficients } = own.place;
  const known = first.second - times[index]!;
  // Another cubic can turn the body, and then the offset is another one.
  if (known < 0 || first.second < own.attitude.times[angle]! || first.second > part.start) return null;
  const begin = part.start - times[index]!;
  const end = part.end - times[index]!;
  let squared = 0;
  for (const row of first.rows) {
    if (row.leastRate !== 0 || row.mostRate !== 0) return null;
    // The attitude is constant. The first reading has already checked the
    // entire rotation vector, including axes held at zero by default.
    if (
      row.unit === "deg" &&
      (row.part === "turnX" ||
      row.part === "turnY" ||
      row.part === "turnZ")
    )
      continue;
    const axis = row.part === "x"
      ? 0
      : row.part === "y"
        ? 1
        : row.part === "z"
          ? 2
          : -1;
    if (axis < 0 || row.unit !== "m") return null;
    const at = 12 * index + 4 * axis;
    const range = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, at, begin, end);
    const a = coefficients[at]!, b = coefficients[at +
      1]!, c = coefficients[at +
      2]!, d = coefficients[at +
      3]!;
    const offset = row.value - (a + known * (b + known * (c + known * d)));
    // Include cancellation at the frame origin and in both Horner evaluations.
    const scale = Math.abs(a) +
      end * (Math.abs(b) +
      end * (Math.abs(c) +
      end * Math.abs(d)));
    const origin = axes.transform.position;
    const local = target.transform.position;
    const error = 128 * Number.EPSILON * (scale + Math.abs(offset) + Math.abs(origin.x) + Math.abs(origin.y)
      + Math.abs(origin.z) + Math.abs(local.x) + Math.abs(local.y) + Math.abs(local.z));
    const outside = Math.max(
      0,
      row.least - (offset + range.least),
      offset + range.greatest - row.most,
    );
    const weight = (outside + error) / row.tolerance;
    squared += weight * weight;
  }
  return squared < 1;

  function pieceOf(curve: IAutoMovieStagedCurve): number {
    if (curve.repeats) return -1;
    const { times } = curve;
    const count: number = times.length - 1;
    if (count <= 0) return -1;
    let low: number = 0;
    let high: number = count;
    while (low < high) {
      const mid: number = (low + high) >>> 1;
      if (times[mid]! <= part.start) low = mid + 1;
      else high = mid;
    }
    const piece: number = low - 1;
    if (piece < 0) return -1;
    return times[piece + 1]! >= part.end ? piece : -1;
  }
}
