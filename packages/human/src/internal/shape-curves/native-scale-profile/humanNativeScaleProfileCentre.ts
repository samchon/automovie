import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";
import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/AutoMovieHumanNativeScaleProfile";


type ICentre = AutoMovieHumanNativeScaleProfile.ICentre;

/**
 * The natural cubic through a centre line's knot samples, continued past its first and last knot along its end tangent.
 *
 * @param knots Material stations in mm, strictly increasing, at least two.
 * @param u The centre's chart u at each knot, mm.
 * @param v The centre's chart v at each knot, mm.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The natural cubic spline is twice continuously differentiable with zero second derivative at both ends, so its tangent continuation keeps the line C2 over a cap; value and both derivatives are the spline's own polynomial reads.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Two engine splines and one read per direction; the knots are the breaks.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Refuses unordered or mismatched samples; no finite difference and no clamped end.
 * @evidence contracts/development/common.md#meaningful-documentation States the interpolant, its continuity and its continuation.
 * @evidence contracts/development/implementation.md#efficient-algorithms One O(n) tridiagonal preparation per direction and an O(log n) read per station.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Both splines are prepared once and shared by every read; the engine's natural spline is reused, not rewritten.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains two knot-sized splines for the caller's lifetime.
 */
export function humanNativeScaleProfileCentre(
  knots: readonly number[],
  u: readonly number[],
  v: readonly number[],
): ICentre {
  if (
    knots.length < 2 ||
    u.length !== knots.length ||
    v.length !== knots.length ||
    !knots.every((s: number, k: number): boolean => k === 0 || s > knots[k - 1]!)
  )
    throw new Error(
      "scaling centre line needs at least two increasing knots with one u and v each",
    );
  const splines: IAutoMovieNaturalCubicSpline[] = [u, v].map(
    (values: readonly number[]): IAutoMovieNaturalCubicSpline =>
      AutoMovieEngineNaturalSpline.create(knots, values),
  );
  const [first, last]: [number, number] = [knots[0]!, knots.at(-1)!];
  function read(k: 0 | 1, station: number): [number, number, number] {
    const end: number | null =
      station < first ? first : station > last ? last : null;
    if (end === null) return AutoMovieEngineNaturalSpline.read(splines[k]!, station);
    const [value, slope]: [number, number, number] =
      AutoMovieEngineNaturalSpline.read(splines[k]!, end);
    return [value + slope * (station - end), slope, 0];
  }
  return {
    jet: (station: number): AutoMovieHumanNativeScaleProfile.IJet => {
      const a: [number, number, number] = read(0, station);
      const b: [number, number, number] = read(1, station);
      return {
        value: [a[0], b[0]],
        first: [a[1], b[1]],
        second: [a[2], b[2]],
      };
    },
    breaks: [...knots],
  };
}
