import type { IPathKnot } from "./IPathKnot";

/**
 * Traverse each constant-acceleration interval at its mean speed.
 * TOPP-RA 8a2a9252 tests/tests/retime/test_desired_duration_algorithm.py:31–48.
 * Two stationary ends on a positive span are a stall, never a finite wait.
 */
export function pathSeconds(
  knots: readonly IPathKnot[],
  squares: readonly number[],
  times?: number[],
  speeds?: number[],
): number {
  let elapsed: number = 0;
  let previous: number = Math.sqrt(squares[0]);
  times?.push(0);
  speeds?.push(previous);
  for (let i: number = 1; i < knots.length; i++) {
    const speed: number = Math.sqrt(squares[i]);
    if (previous + speed === 0) return Infinity;
    const next: number = elapsed +
      2 * (knots[i].position - knots[i - 1].position) / (previous + speed);
    if (!(next > elapsed && Number.isFinite(next))) return NaN;
    elapsed = next;
    previous = speed;
    times?.push(next);
    speeds?.push(speed);
  }
  return elapsed;
}
