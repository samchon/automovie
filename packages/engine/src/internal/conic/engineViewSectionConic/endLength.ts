import type { IAutoMovieConicHermite } from "@automovie/interface";

import type { IEndPanel } from "./IEndPanel";

/**
 * Enclose a convex rational end between chord and control-polygon lengths.
 * Closing the convex arc by its chord gives a convex body inside the closed
 * control polygon; monotonicity of convex perimeter proves the upper bound.
 * Positive rational de Casteljau subdivision retains those premises. This
 * uses the geometric subdivision principle of Gravesen's rational-curve
 * length work (1997), not the polynomial-only estimator's degree formula.
 * Null when the subdivision exhausts its work or depth.
 */
export function endLength(
  patch: IAutoMovieConicHermite.IPatch,
  tolerance: number,
  axisScale: readonly [number, number] = [1, 1],
): number | null {
  const scale: number = Math.max(...patch.weights);
  const controls: [number, number, number][] = patch.points.map(
    (
      point: readonly [number, number],
      i: number,
    ): [number, number, number] => {
      const weight: number = patch.weights[i]! / scale;
      return [point[0] * weight, point[1] * weight, weight];
    },
  );
  const pending: IEndPanel[] = [{ controls, tolerance, depth: 0 }];
  let total: number = 0;
  let visits: number = 0;
  while (pending.length > 0) {
    if (++visits > 8192) return null;
    const current: IEndPanel = pending.pop()!;
    const points: [number, number][] = current.controls.map(
      (point: readonly [number, number, number]): [number, number] => [
        patch.deficit * axisScale[0] * (point[0] / point[2]),
        patch.height * axisScale[1] * (point[1] / point[2]),
      ],
    );
    const lower: number = Math.hypot(
      points[3]![0] - points[0]![0],
      points[3]![1] - points[0]![1],
    );
    let upper: number = 0;
    for (let i: number = 1; i < 4; i++)
      upper += Math.hypot(
        points[i]![0] - points[i - 1]![0],
        points[i]![1] - points[i - 1]![1],
      );
    const floor: number = 64 * Number.EPSILON * (upper + lower);
    if (upper - lower <= Math.max(2 * current.tolerance, floor)) {
      total += (lower + upper) / 2;
      continue;
    }
    if (current.depth >= 24) return null;
    const rows: (readonly (readonly [number, number, number])[])[] = [
      current.controls,
    ];
    for (let order: number = 1; order < 4; order++) {
      const previous: readonly (readonly [number, number, number])[] =
        rows[order - 1]!;
      rows.push(
        previous
          .slice(1)
          .map(
            (
              point: readonly [number, number, number],
              i: number,
            ): [number, number, number] => [
              (previous[i]![0] + point[0]) / 2,
              (previous[i]![1] + point[1]) / 2,
              (previous[i]![2] + point[2]) / 2,
            ],
          ),
      );
    }
    const left: (readonly [number, number, number])[] = rows.map(
      (
        row: readonly (readonly [number, number, number])[],
      ): readonly [number, number, number] => row[0]!,
    );
    const right: (readonly [number, number, number])[] = rows
      .map(
        (
          row: readonly (readonly [number, number, number])[],
        ): readonly [number, number, number] => row[row.length - 1]!,
      )
      .reverse();
    pending.push(
      {
        controls: right,
        tolerance: current.tolerance / 2,
        depth: current.depth + 1,
      },
      {
        controls: left,
        tolerance: current.tolerance / 2,
        depth: current.depth + 1,
      },
    );
  }
  return total;
}
