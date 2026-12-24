import type {
  IAutoMovieMotionLegged,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pchipSlopes } from "./pchipSlopes";

// Use the timed trajectory's monotone Hermite law, with zero tangent at stops.
export function prepareLeggedTrack(
  keys: readonly IAutoMovieMotionLegged.IPoseKey[],
  values: readonly IAutoMovieVector3[],
): (index: number, share: number) => IAutoMovieVector3 {
  const points = values.map((value, i) => ({ ...value, time: keys[i]!.time }));
  function coordinate(
    axis: keyof IAutoMovieVector3,
  ): (
    index: number,
    share: number,
  ) => number {
    const slopes: number[] = pchipSlopes(points, axis);
    const spans = points.slice(1).map((b, i) => {
      const a = points[i]!;
      const dt: number = b.time - a.time;
      const left: number = keys[i]!.stop ? 0 : dt * slopes[i]!;
      const right: number = keys[i + 1]!.stop ? 0 : dt * slopes[i + 1]!;
      const delta: number = b[axis] - a[axis];
      const cubic: number = left + right - 2 * delta;
      const square: number = delta - left - cubic;
      if (
        !Number.isFinite(Math.abs(a[axis]) + Math.abs(left) + Math.abs(square) + Math.abs(cubic))
      )
        throw new RangeError("Unrepresentable posture curve.");
      return (u: number): number => a[axis] + u * (left + u * (square + u * cubic));
    });
    return (i, u) => spans[i]?.(u) ?? values[i]![axis];
  }
  const x = coordinate("x");
  const y = coordinate("y");
  const z = coordinate("z");
  return (i, u) => ({ x: x(i, u), y: y(i, u), z: z(i, u) });
}
