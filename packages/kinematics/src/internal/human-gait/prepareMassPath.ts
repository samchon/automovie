import { AutoMovieGeometrySortedSearchOperations as Sorted } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMassState } from "./IMassState";
import type { IPressureSpan } from "./IPressureSpan";
import { solvePendulumAxis } from "./solvePendulumAxis";

/**
 * Prepare the path of a linear pendulum over moving pressure.
 *
 * Every axis follows `x'' = w^2 (x - z)`, height included, so a pressure that
 * climbs a stair lifts the path with it (Englsberger, Ott and Albu-Schaeffer
 * 2015, IEEE Transactions on Robotics 31:355, the three-axis form). A flight
 * keeps the level velocity; the height stays between the two supports there,
 * since the arc of a leap belongs to the flight's own law.
 *
 * @param props.spans The pressure in order without gaps, at least one span. The
 *   first and the last bear.
 * @param props.frequency `sqrt(g / h)` for a mass centre `h` above the support.
 * @param props.first The state at the first span's start.
 * @param props.last The state at the last span's end.
 * @returns The state at a second, the end states outside the spans, and the
 *   pressure shifts of the first and the last support that meet both states.
 */
export function prepareMassPath(props: {
  spans: readonly IPressureSpan[];
  frequency: number;
  first: IMassState;
  last: IMassState;
}): {
  read: (second: number) => IMassState;
  shifts: readonly [first: IAutoMovieVector3, last: IAutoMovieVector3];
} {
  const { frequency, first, last } = props;
  // One support that starts and ends the path shifts once in each half.
  const spans: readonly IPressureSpan[] = props.spans.length > 1
    ? props.spans
    : halve(props.spans[0]!);
  function solve(axis: Axis): Solution {
    return solvePendulumAxis(
      spans.map((span: IPressureSpan) => ({
        seconds: span.end - span.start,
        from: span.from[axis],
        to: span.to[axis],
        flight: span.flight && axis !== "y",
      })),
      frequency,
      [first.position[axis], first.velocity[axis]],
      [last.position[axis], last.velocity[axis]],
    );
  }
  const solutions: Readonly<Record<Axis, Solution>> = {
    x: solve("x"),
    y: solve("y"),
    z: solve("z"),
  };
  const starts: Float64Array = Float64Array.from([
    ...spans.map((span: IPressureSpan): number => span.start),
    spans.at(-1)!.end,
  ]);

  function read(second: number): IMassState {
    if (second <= starts[0]!) return first;
    if (second >= starts[spans.length]!) return last;
    const k: number = Sorted.locateSpan(starts, second);
    const span: IPressureSpan = spans[k]!;
    const seconds: number = span.end - span.start;
    const time: number = second - span.start;
    const shrink: number = -Math.expm1(-2 * frequency * seconds);
    // sinh(w (T - t)) / sinh(w T) and sinh(w t) / sinh(w T), without overflow.
    const near: number = -Math.exp(-frequency * time) * Math.expm1(-2 * frequency * (seconds - time)) /
      shrink;
    const far: number = -Math.exp(-frequency * (seconds - time)) * Math.expm1(-2 * frequency * time) /
      shrink;
    const nearRate: number = -frequency * Math.exp(-frequency * time) * (1 +
      Math.exp(-2 * frequency * (seconds - time))) /
      shrink;
    const farRate: number = frequency * Math.exp(-frequency * (seconds - time)) * (1 +
      Math.exp(-2 * frequency * time)) /
      shrink;
    const position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const axis of ["x", "y", "z"] as const) {
      const { knots, shifts }: Solution = solutions[axis];
      const a: number = knots[k]!, b: number = knots[k + 1]!;
      if (span.flight && axis !== "y") {
        velocity[axis] = (b - a) / seconds;
        position[axis] = a + velocity[axis] * time;
        continue;
      }
      const shift: number = (k === 0 ? shifts[0] : 0) +
        (k === spans.length - 1 ? shifts[1] : 0);
      const rate: number = (span.to[axis] - span.from[axis]) / seconds;
      const from: number = a -
        span.from[axis] -
        shift, to: number = b -
        span.to[axis] -
        shift;
      position[axis] =
        span.from[axis] + shift + rate * time + from * near + to * far;
      velocity[axis] = rate + from * nearRate + to * farRate;
    }
    return { position, velocity };
  }
  function shift(index: 0 | 1): IAutoMovieVector3 {
    return {
      x: solutions.x.shifts[index],
      y: solutions.y.shifts[index],
      z: solutions.z.shifts[index],
    };
  }
  return { read, shifts: [shift(0), shift(1)] };
}
type Axis = "x" | "y" | "z";

type Solution = ReturnType<typeof solvePendulumAxis>;

function halve(span: IPressureSpan): readonly IPressureSpan[] {
  const end: number = (span.start + span.end) / 2;
  const to: IAutoMovieVector3 = {
    x: (span.from.x + span.to.x) / 2,
    y: (span.from.y + span.to.y) / 2,
    z: (span.from.z + span.to.z) / 2,
  };
  return [
    { ...span, end, to },
    { ...span, start: end, from: to },
  ];
}
