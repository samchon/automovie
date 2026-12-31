import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDrivenCurve } from "@automovie/interface";

/**
 * Weights that carry shapes stored at a few angles of a turn over the whole turn.
 *
 * Derived. A point that stays where it is while its bone turns by `a` moves before the turn by
 * R(-a) p - p, which sin a and 1 - cos a span. A corrective whose weight grows with the angle adds
 * the angle itself, here as a - sin a, which is small where the angle is. Each curve is the sum of
 * these that is 1 at its own angle and 0 at the other ones, so shapes read at as many angles as there
 * are terms stand right at every angle between them.
 *
 * On a step h in radians, chord error is at most h²/8 times
 * the largest second derivative. For a weighted displacement with
 * coefficients A, B, C the second derivative is (C - A) sin a + B cos a.
 * Its norm is bounded by hypot(|C - A|, |B|). A rigid 100 mm arc
 * has curvature term 100 mm, hence at most 0.00381 mm per degree.
 * This bound alone cannot certify the gap between two moving edges.
 *
 * @param angles Two or three angles in degrees, each greater than the one before it and all over 0.
 * @returns One curve over the angle in degrees for each of them, all 0 at 0.
 */
export function layHumanTurnCurves(
  angles: readonly number[],
): IAutoMovieDrivenCurve[] {
  const count = angles.length;
  const terms = (angle: number): number[] => {
    const turn = angle / DEGREES;
    const half = AutoMovieGeometryMath.sin(turn / 2);
    const sine = AutoMovieGeometryMath.sin(turn);
    const even = 2 * half * half;
    return count === 2 ? [sine, even] : [sine, even, turn - sine];
  };
  const solve = AutoMovieGeometryMath.prepareLinearSystem(angles.map(terms))!;
  const coefficients = angles.map((own) => solve(angles.map((angle) => angle === own ? 1 : 0)));
  const curves: IAutoMovieDrivenCurve[] = angles.map(() => ({ points: [{ source: 0, output: 0 }] }));
  let from = 0;
  for (const angle of angles) {
    const steps = Math.ceil((angle - from) / STEP);
    for (let i = 1; i < steps; ++i) {
      const source = from + ((angle - from) * i) / steps;
      const basis = terms(source);
      for (let j = 0; j < count; ++j) {
        const shares = coefficients[j]!;
        let output = 0;
        for (let k = 0; k < count; ++k) output += shares[k]! * basis[k]!;
        curves[j]!.points.push({ source, output });
      }
    }
    for (let j = 0; j < count; ++j)
      curves[j]!.points.push({ source: angle, output: angle === angles[j] ? 1 : 0 });
    from = angle;
  }
  return curves;
}

const DEGREES: number = 180 / Math.PI;

/** Greatest way between two points of a curve, degrees. */
const STEP: number = 1;
