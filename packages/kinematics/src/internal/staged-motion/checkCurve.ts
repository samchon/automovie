import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ReportDamage } from "./ReportDamage";
import { leavesSphere } from "./leavesSphere";
import { pointsAt } from "./pointsAt";

/** Tolerance of the length of a quaternion, that of `IAutoMovieRigidTransform`. */
const UNIT: number = 1e-6;

/**
 * Least length of a quaternion in the middle of a piece. Brought to unit length, a
 * rounding error there grows by a factor of 2 at most.
 */
const MIDDLE: number = 0.5;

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
  const rising: number = times.findIndex(
    (second, index) => index > 0 && (times[index - 1]! < second) === false,
  );
  if (rising > 0)
    return report([...segments, "times", rising], times[rising]!, `A second behind ${times[rising - 1]!}`);
  if (repeats) {
    const { count, rise } = repeats;
    if (!pointsAt(count - 2, Infinity))
      return report([...segments, "repeats", "count"], count, "A whole number from 2 on");
    if (rise.length !== width)
      return report([...segments, "repeats", "rise"], rise.length, `${width} numbers, one for each component`);
    // A rise of the four numbers of an attitude is no turn.
    const turned: number = curve.kind === "attitude"
      ? rise.findIndex((one) => one !== 0)
      : -1;
    if (turned >= 0)
      return report([...segments, "repeats", "rise", turned], rise[turned]!, "0 for an attitude");
  }
  if (curve.kind !== "attitude") return;
  const lengths: (readonly [number, number, number])[] = [];
  for (let i: number = 0; i < pieces; ++i) {
    const span: number = times[i + 1]! - times[i]!;
    const lengthAt = (u: number): number => {
      let squared: number = 0;
      for (let first: number = 16 * i; first < 16 * (i + 1); first += 4) {
        const value: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
          coefficients,
          first,
          u,
        );
        squared += value * value;
      }
      return Math.sqrt(squared);
    };
    const interior: number = Math.min(
      lengthAt(span / 4),
      lengthAt(span / 2),
      lengthAt((3 * span) / 4),
    );
    lengths.push([lengthAt(0), interior, lengthAt(span)]);
  }
  const isNear = (length: number, most: number): boolean => Math.abs(length - 1) <= most;
  const isUnit = (knot: number): boolean =>
    (knot === 0 || isNear(lengths[knot - 1]![2], UNIT)) &&
    (knot === pieces || isNear(lengths[knot]![0], UNIT));
  const isWhole = (length: number, knot: number): boolean =>
    isNear(length, UNIT) || isNear(length, UNIT + leavesSphere(curve, knot, isUnit));
  for (const [i, [begin, middle, end]] of lengths.entries()) {
    const found: number | undefined = !isWhole(begin, i)
      ? begin
      : !isWhole(end, i + 1)
        ? end
        : middle >= MIDDLE
          ? undefined
          : middle;
    if (found !== undefined)
      return report(
        [...segments, "coefficients", 16 * i],
        found,
        `A quaternion of length 1 within ${UNIT} at both ends of the piece, or as near to it as the chord between the next knots of that length, and of at least ${MIDDLE} in its middle`,
      );
  }
}
