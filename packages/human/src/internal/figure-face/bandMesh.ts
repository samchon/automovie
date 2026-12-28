import type { IAutoMovieMesh, IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IFaceColumn } from "./IFaceColumn";
import type { IFaceKey } from "./IFaceKey";

/**
 * Build a flat closed plate from the columns of a mark, with a morph target for each of its other
 * shapes.
 *
 * Every column is divided into equal steps, so the plate can bend over the head in both
 * directions.
 *
 * @param height Height of its face over the head, metres.
 * @param depth Its thickness, metres. The part of it below the head is not seen.
 */
export function bandMesh(
  rest: readonly IFaceColumn[],
  height: number,
  depth: number,
  keys: readonly IFaceKey[] = [],
): IAutoMovieMesh {
  const layer: number = rest.length * (STEPS + 1);
  const positions: number[] = pointsOf(rest, 0);
  const indices: number[] = [];
  for (let column: number = 0; column + 1 < rest.length; ++column)
    for (let step: number = 0; step < STEPS; ++step) {
      const [a, b, c, d]: readonly [number, number, number, number] = [
        at(column, step), at(column + 1, step), at(column + 1, step + 1), at(column, step + 1),
      ];
      indices.push(a, b, c, a, c, d);
      indices.push(layer + a, layer + c, layer + b, layer + a, layer + d, layer + c);
    }
  const last: number = rest.length - 1;
  // Round the face against the clock, as it is seen from ahead.
  const rim: readonly number[] = [
    ...rest.map((_, column) => at(column, 0)),
    ...Array.from({ length: STEPS - 1 }, (_, step) => at(last, step + 1)),
    ...rest.map((_, column) => at(last - column, STEPS)),
    ...Array.from({ length: STEPS - 1 }, (_, step) => at(0, STEPS - 1 - step)),
  ];
  for (const [i, from] of rim.entries()) {
    const to: number = rim[(i + 1) % rim.length]!;
    indices.push(layer + from, layer + to, to, layer + from, to, from);
  }
  return {
    positions, indices, normals: null, uvs: null, skin: null,
    targets: keys.map(({ name, columns, ahead, factors }): IAutoMovieMeshMorphTarget => ({
      name,
      positions: pointsOf(columns, ahead ?? 0).map((value, i) => value - positions[i]!),
      normals: null,
      weight: { factors },
    })),
  };

  function at(column: number, step: number): number {
    return column * (STEPS + 1) + step;
  }

  /** The points of the face and behind them those of the back. */
  function pointsOf(columns: readonly IFaceColumn[], ahead: number): number[] {
    return [height + ahead, height + ahead - depth].flatMap((z) =>
      columns.flatMap(({ low, high }) =>
        Array.from({ length: STEPS + 1 }, (_, step): readonly number[] => {
          const share: number = step / STEPS;
          return [
            low[0] + (high[0] - low[0]) * share,
            low[1] + (high[1] - low[1]) * share,
            z,
          ];
        }).flat()));
  }
}

/** Steps along a column. */
const STEPS: number = 4;
