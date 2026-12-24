/**
 * Solve one axis of the linear pendulum `x'' = w^2 (x - z)` for its positions at
 * the spans' ends.
 *
 * `z` is the pressure point. Between two known ends the motion is a pair of
 * hyperbolic sines, so equal velocities at each shared end give a tridiagonal,
 * diagonally dominant system in the positions. Shooting forward instead would
 * grow by `e^(w t)`.
 *
 * The end states over-determine the pendulum by two values. Two constant shifts
 * of the pressure, over the first and the last span, meet them, as a standing
 * body leans off its rest and comes back to it.
 *
 * Kajita et al. 2001, 2003 (linear pendulum). IHMC Open Robotics Software
 * `CoMTrajectoryPlanner.java:36-60, 268-321` at 4d2cfccb (one coefficient set
 * per contact phase, continuity between them, a final point at rest).
 *
 * @param spans The spans in order, at least two.
 * @param frequency The pendulum's `w`, per second.
 * @param first The position and velocity at the start.
 * @param last The position and velocity at the end.
 * @returns The positions at the spans' ends, one more than the spans, and the
 *   shifts of the first and the last span's pressure, metres.
 */
export function solvePendulumAxis(
  spans: readonly IAxisSpan[],
  frequency: number,
  first: readonly [position: number, velocity: number],
  last: readonly [position: number, velocity: number],
): { knots: Float64Array; shifts: readonly [first: number, last: number] } {
  const count: number = spans.length;
  const laws: readonly IAxisLaw[] = spans.map((span: IAxisSpan): IAxisLaw => {
    if (span.flight)
      return { far: 1 / span.seconds, near: 1 / span.seconds, start: 0, end: 0 };
    const decay: number = Math.exp(-frequency * span.seconds);
    const share: number = -Math.expm1(-2 * frequency * span.seconds);
    const far: number = 2 * frequency * decay / share;
    const near: number = frequency * (1 + decay * decay) / share;
    const rate: number = (span.to - span.from) / span.seconds;
    return {
      far,
      near,
      start: rate - far * span.to + near * span.from,
      end: rate - near * span.to + far * span.from,
    };
  });

  // The elimination is one for the pressure and for both unit shifts.
  const pivots: Float64Array = new Float64Array(count);
  for (let k: number = 1; k < count; ++k) {
    const carried: number = k > 1 ? laws[k - 1]!.far ** 2 / pivots[k - 1]! : 0;
    pivots[k] = laws[k - 1]!.near + laws[k]!.near - carried;
  }
  function solve(
    start: number,
    end: number,
    load: (k: number) => number,
  ): Float64Array {
    const knots: Float64Array = new Float64Array(count + 1);
    knots[0] = start;
    knots[count] = end;
    for (let k: number = 1; k < count; ++k) {
      const carried: number = k > 1
        ? laws[k - 1]!.far * knots[k - 1]! / pivots[k - 1]!
        : laws[0]!.far * start;
      knots[k] = load(k) + carried;
    }
    for (let k: number = count - 1; k > 0; --k)
      knots[k] = (knots[k]! + laws[k]!.far * knots[k + 1]!) / pivots[k]!;
    return knots;
  }
  const head: IAxisLaw = laws[0]!;
  const tail: IAxisLaw = laws[count - 1]!;
  // A unit shift of a span's pressure adds this to its start velocity and takes
  // it from its end velocity.
  const push: readonly [number, number] = [
    head.near - head.far,
    tail.near - tail.far,
  ];
  const base: Float64Array = solve(
    first[0],
    last[0],
    (k: number): number => laws[k]!.start - laws[k - 1]!.end,
  );
  const early: Float64Array = solve(0, 0, (k: number): number =>
    k === 1 ? push[0] : 0,
  );
  const late: Float64Array = solve(0, 0, (k: number): number =>
    k === count - 1 ? push[1] : 0,
  );
  function opening(knots: Float64Array): number {
    return head.far * knots[1]! - head.near * knots[0]!;
  }
  function closing(knots: Float64Array): number {
    return tail.near * knots[count]! - tail.far * knots[count - 1]!;
  }
  const a: number = opening(early) + push[0], b: number = opening(late);
  const c: number = closing(early), d: number = closing(late) - push[1];
  const p: number = first[1] - opening(base) - head.start;
  const q: number = last[1] - closing(base) - tail.end;
  const determinant: number = a * d - b * c;
  const shifts: readonly [number, number] = [
    (p * d - b * q) / determinant,
    (a * q - c * p) / determinant,
  ];
  return {
    knots: base.map(
      (value: number, k: number): number => value + shifts[0] * early[k]! + shifts[1] * late[k]!,
    ),
    shifts,
  };
}

/** One interval of the linear pendulum on one axis. */
interface IAxisSpan {
  seconds: number;
  from: number;
  to: number;
  flight: boolean;
}

/** The velocities at both ends as linear functions of the positions there. */
interface IAxisLaw {
  /** Per second, on the far position. */
  far: number;

  /** Per second, on the near position. */
  near: number;

  /** The start velocity at zero positions. */
  start: number;

  /** The end velocity at zero positions. */
  end: number;
}
