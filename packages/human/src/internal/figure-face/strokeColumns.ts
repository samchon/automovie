import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IFaceColumn } from "./IFaceColumn";

/**
 * Cut a pen stroke along a line into columns square to it, so that it stays as wide where it
 * slants.
 *
 * @param points The line from the right of the person to the left, two points at least.
 * @param half Half the width of the stroke at each point, metres.
 */
export function strokeColumns(
  points: readonly (readonly [x: number, y: number])[],
  half: readonly number[],
): readonly IFaceColumn[] {
  return points.map(([x, y], i): IFaceColumn => {
    const [fromX, fromY] = points[Math.max(0, i - 1)]!;
    const [toX, toY] = points[Math.min(points.length - 1, i + 1)]!;
    const length: number = AutoMovieGeometryMath.hypot(toX - fromX, toY - fromY);
    const across: number = (-half[i]! * (toY - fromY)) / length;
    const up: number = (half[i]! * (toX - fromX)) / length;
    return { low: [x - across, y - up], high: [x + across, y + up] };
  });
}
