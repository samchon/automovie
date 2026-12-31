import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ReportDamage } from "./ReportDamage";
import { checkAttitude } from "./checkAttitude";

const WIDTHS: Readonly<Record<IAutoMovieStagedCurve["kind"], number>> = {
  scalar: 1,
  place: 3,
  attitude: 4,
};

/**
 * Test the lengths and the times of one curve, its passes, and the lengths of its quaternions.
 *
 * A knot inside a cubic between two knots of length 1 may lie off the unit sphere as far as `leavesSphere` tells.
 */
export function checkCurve(
  curve: IAutoMovieStagedCurve,
  segments: readonly (string | number)[],
  report: ReportDamage,
): void {
  const { width, times, coefficients, repeats } = curve;
  const pieces: number = times.length - 1;
  if (width !== WIDTHS[curve.kind])
    return report([...segments, "width"], width, `${WIDTHS[curve.kind]} for a curve of the kind ${curve.kind}`);
  if (pieces < 1)
    return report([...segments, "times"], times.length, "At least two times");
  if (coefficients.length !== 4 * width * pieces)
    return report([...segments, "coefficients"], coefficients.length, `${4 * width * pieces} numbers for ${pieces} pieces of width ${width}`);
  const { overflowsBinary64 } = AutoMovieGeometryMath;
  if (curve.terminal) {
    const held = curve.terminal;
    if (held.length !== width)
      return report([...segments, "terminal"], held.length, `${width} held components`);
    for (let i = 0; i < width; ++i) {
      // Adding the last pass rise can overflow independently of the polynomial.
      const value = held[i]! + (repeats ? repeats.rise[i]! * (repeats.count - 1) : 0);
      if (overflowsBinary64(value))
        return report([...segments, "terminal", i], held[i]!, "A representable held component");
    }
    if (curve.kind === "attitude") {
      const length = AutoMovieGeometryMath.norm(held);
      if (Math.abs(length - 1) > checkAttitude.UNIT)
        return report([...segments, "terminal"], length, "A held quaternion of unit length");
    }
  }
  for (let i = 1; i < times.length; ++i) {
    const span = times[i]! - times[i - 1]!;
    // Subtraction of opposite knot times can overflow.
    if (span > 0 && !overflowsBinary64(span)) continue;
    return report(
      [...segments, "times", i],
      times[i]!,
      `A second a representable duration after ${times[i - 1]!}`,
    );
  }
  for (let piece = 0; piece < pieces; ++piece) {
    const span = times[piece + 1]! - times[piece]!;
    for (let axis = 0; axis < width; ++axis) {
      // Bound each Horner step over [0, span]. Its extrema use either
      // zero or the far end because the local time is nonnegative.
      const base = 4 * (piece * width + axis);
      let low = coefficients[base + 3]!;
      let high = low;
      for (let order = 2; order >= 0; --order) {
        low = Math.min(0, low * span);
        high = Math.max(0, high * span);
        // Products and sums in playback can overflow separately.
        if (low <= high && !overflowsBinary64(low) && !overflowsBinary64(high)) {
          const term = coefficients[base + order]!;
          low += term;
          high += term;
          if (
            low <= high &&
            !overflowsBinary64(low) &&
            !overflowsBinary64(high)
          )
            continue;
          return report(
            [...segments, "coefficients", base + order],
            term,
            "A representable sum over the piece",
          );
        }
        const index = base + order + 1;
        return report(
          [...segments, "coefficients", index],
          coefficients[index]!,
          "A representable product over the piece",
        );
      }
    }
  }
  if (repeats) {
    const { count, rise } = repeats;
    // Every pass must have a distinct integer index, including its successor.
    const counted = Number.isSafeInteger(count) && count >= 2;
    if (!counted)
      return report([...segments, "repeats", "count"], count, "A safe integer from 2 on");
    if (rise.length !== width)
      return report([...segments, "repeats", "rise"], rise.length, `${width} numbers, one for each component`);
    const last = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, pieces, count - 1);
    // Shifting by all earlier passes can overflow the time or displacement.
    if (overflowsBinary64(last))
      return report([...segments, "repeats", "count"], count, "A representable last second");
    for (let i = 0; i < rise.length; ++i) {
      const shift = rise[i]! * (count - 1);
      const start = coefficients[4 * i]!;
      const final = start + shift;
      const advances = shift >= 0 ? final >= start : final <= start;
      if (advances && !overflowsBinary64(shift) && !overflowsBinary64(final))
        continue;
      return report(
        [...segments, "repeats", "rise", i],
        rise[i]!,
        "A representable start of the last pass",
      );
    }
    // A rise of the four numbers of an attitude is no turn.
    const turned: number = curve.kind === "attitude"
      ? rise.findIndex((one) => one !== 0)
      : -1;
    if (turned >= 0)
      return report([...segments, "repeats", "rise", turned], rise[turned]!, "0 for an attitude");
  }
  if (curve.kind !== "attitude") return;
  const fault = checkAttitude(curve);
  if (fault === null) return;
  const { UNIT, MIDDLE } = checkAttitude;
  report(
    [...segments, "coefficients", 16 * fault.piece],
    fault.found,
    `A quaternion of length 1 within ${UNIT} at both ends of the piece, or as near to it as the chord between the next knots of that length, and of at least ${MIDDLE} in its middle`,
    fault.found === null ? "undecided" : "damaged",
  );
}
