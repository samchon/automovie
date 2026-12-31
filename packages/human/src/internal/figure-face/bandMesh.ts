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
  const changes = keys.length > 1
    ? new Map<readonly IFaceColumn[], { ahead: number; values: number[] }>()
    : undefined;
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
      positions: delta(columns, ahead ?? 0),
      normals: null,
      weight: { factors },
    })),
  };

  function at(column: number, step: number): number {
    return column * (STEPS + 1) + step;
  }

  /** Make the two surfaces from the same unrounded points. */
  function pointsOf(columns: readonly IFaceColumn[], ahead: number): number[] {
    const front = height + ahead;
    const back = front - depth;
    const stride = 3 * (STEPS + 1) * columns.length;
    const result: number[] = new Array(2 * stride);
    let i = 0;
    for (const { low, high } of columns) {
      const [x, y] = low;
      const dx = high[0] - x;
      const dy = high[1] - y;
      for (let step = 0; step <= STEPS; ++step) {
        const share = step / STEPS;
        result[i] = x + dx * share;
        result[i + 1] = y + dy * share;
        result[i + 2] = front;
        result[i + stride] = result[i]!;
        result[i + stride + 1] = result[i + 1]!;
        result[i + stride + 2] = back;
        i += 3;
      }
    }
    return result;
  }

  /** Several lid drivers use the same stroke. Keep each output mutable. */
  function delta(columns: readonly IFaceColumn[], ahead: number): number[] {
    const known = changes?.get(columns);
    if (known) {
      const copy = known.values.slice();
      if (known.ahead !== ahead) {
        const front = height + ahead;
        const back = front - depth;
        for (let i = 2; i < copy.length; i += 3)
          copy[i] = (i < 3 * layer ? front : back) - positions[i]!;
      }
      return copy;
    }
    const values = pointsOf(columns, ahead);
    for (let i = 0; i < values.length; ++i) values[i]! -= positions[i]!;
    changes?.set(columns, { ahead, values });
    return values;
  }
}

/** Steps along a column. */
const STEPS: number = 4;
