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
 * Between two points `STEP` apart a curve runs straight, which leaves r STEP^2 / 8 of a turn at the
 * radius r: 0.004 mm at 0.1 m.
 *
 * @param angles Two or three angles in degrees, each greater than the one before it and all over 0.
 * @returns One curve over the angle in degrees for each of them, all 0 at 0.
 */
export function layHumanTurnCurves(
  angles: readonly number[],
): IAutoMovieDrivenCurve[] {
  const terms = (angle: number): number[] => {
    const turn: number = angle / DEGREES;
    const half: number = AutoMovieGeometryMath.sin(turn / 2);
    const sine: number = AutoMovieGeometryMath.sin(turn);
    return [sine, 2 * half * half, turn - sine].slice(0, angles.length);
  };
  const solve: (right: readonly number[]) => number[] =
    AutoMovieGeometryMath.prepareLinearSystem(angles.map(terms))!;
  return angles.map((own: number): IAutoMovieDrivenCurve => {
    const shares: number[] = solve(angles.map((angle: number): number => (angle === own ? 1 : 0)));
    return {
      points: [
        { source: 0, output: 0 },
        ...angles.flatMap((angle: number, n: number) => {
          const from: number = angles[n - 1] ?? 0;
          const count: number = Math.ceil((angle - from) / STEP);
          return Array.from({ length: count }, (_, i: number) => {
            if (i + 1 === count)
              return { source: angle, output: angle === own ? 1 : 0 };
            const source: number = from + ((angle - from) * (i + 1)) / count;
            return {
              source,
              output: terms(source).reduce((
                sum: number,
                term: number,
                k: number,
              ): number => sum + shares[k]! * term, 0),
            };
          });
        }),
      ],
    };
  });
}

const DEGREES: number = 180 / Math.PI;

/** Greatest way between two points of a curve, degrees. */
const STEP: number = 1;
