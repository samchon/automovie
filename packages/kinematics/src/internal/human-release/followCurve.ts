import { poseCurve } from "../human-action/poseCurve";

// Drake a09e1934 common/trajectories/piecewise_polynomial.cc:942-977,
// test/piecewise_polynomial_generation_test.cc:469-497. The Hermite
// derivative has Bernstein controls v, 3d/T - v, 0. If the middle control
// is negative, use two linear speed ramps through the mean speed d/T.
// Integrating their trapezoids fixes the break at d/v. This keeps forward
// travel through the authored end, even when recovery is long.
export function followCurve(speed: number, distance: number, duration: number) {
  if (!(speed > 0 && speed <= Number.MAX_VALUE && distance > 0 && distance <= Number.MAX_VALUE &&
      duration > 0 && duration <= Number.MAX_VALUE)) return null;
  const mean: number = distance / duration;
  const start = { second: 0, value: 0, velocity: speed };
  const end = { second: duration, value: distance, velocity: 0 };
  const turn: number = distance / speed;
  const split: boolean = speed > 3 * mean;
  if (split && !(turn > 0 && turn < duration)) return null;
  const path = poseCurve(
    split
      ? [
          start,
          { second: turn, value: (distance + mean * turn) / 2, velocity: mean },
          end,
        ]
      : [start, end],
  );
  return path.speed <= Number.MAX_VALUE && path.extent <= Number.MAX_VALUE
    ? (elapsed: number): number => path.at(elapsed, false).value
    : null;
}
