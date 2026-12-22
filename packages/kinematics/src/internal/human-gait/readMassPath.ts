import { AutoMovieGeometrySortedSearchOperations as Sorted } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMassPath } from "./IMassPath";
import type { IMassState } from "./IMassState";

/** Read the state of a solved pendulum at a second, the end states outside its spans. */
export function readMassPath({ frequency, first, last, spans }: IMassPath): (second: number) => IMassState {
  const starts: Float64Array = Float64Array.from([
    ...spans.map((span): number => span.start), ...spans.slice(-1).map((span): number => span.end)]);
  return (second: number): IMassState => {
    if (!spans.length || second >= starts[spans.length]!) return last;
    if (second <= starts[0]!) return first;
    const { start, end, from, to, near, far }: IMassPath["spans"][number] = spans[Sorted.locateSpan(starts, second)]!;
    const seconds: number = end - start;
    const time: number = second - start;
    const shrink: number = -Math.expm1(-2 * frequency * seconds);
    // sinh(w (T - t)) / sinh(w T) and sinh(w t) / sinh(w T), without overflow.
    const a: number = -Math.exp(-frequency * time) * Math.expm1(-2 * frequency * (seconds - time)) / shrink;
    const b: number = -Math.exp(-frequency * (seconds - time)) * Math.expm1(-2 * frequency * time) / shrink;
    const da: number = -frequency * Math.exp(-frequency * time) * (1 + Math.exp(-2 * frequency * (seconds - time))) / shrink;
    const db: number = frequency * Math.exp(-frequency * (seconds - time)) * (1 + Math.exp(-2 * frequency * time)) / shrink;
    const position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const axis of ["x", "y", "z"] as const) {
      const rate: number = (to[axis] - from[axis]) / seconds;
      position[axis] = from[axis] + rate * time + near[axis] * a + far[axis] * b;
      velocity[axis] = rate + near[axis] * da + far[axis] * db;
    }
    return { position, velocity };
  };
}
