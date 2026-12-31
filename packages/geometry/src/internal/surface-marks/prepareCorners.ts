import type { IAutoMovieVector3 } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import type { ICorners } from "./ICorners";
import type { ISpan } from "./ISpan";
import { holdsPoint } from "./holdsPoint";
import { readCorner } from "./readCorner";
import { spanPoints } from "./spanPoints";

/**
 * Sort the corners of a surface into even cells, so that a box asks only those around it.
 *
 * A surface that is flat along an axis has one layer of cells there.
 */
export function prepareCorners(positions: Float64Array): ICorners {
  const count: number = positions.length / 3;
  const whole: ISpan = spanPoints(positions);
  const widths: readonly number[] = [0, 1, 2].map((axis) => (count
    ? whole.most[axis]! - whole.least[axis]!
    : 0));
  const edge: number = edgeOf(widths, count / FILL);
  // Extreme aspect ratios can overflow the volume product or make its
  // geometric mean round to zero. One direct pass still visits each point once.
  if (edge === 0 || edge === Infinity || widths.includes(Infinity))
    return {
      edge: Number.MAX_VALUE,
      within: (span, reach, take) => {
        for (let i: number = 0; i < count; ++i) {
          const point: IAutoMovieVector3 = readCorner(positions, i);
          if (holdsPoint(span, point, reach)) take(i, point);
        }
      },
    };
  const cells: readonly number[] = widths.map(
    (width) => Math.floor(width / edge) + 1,
  );
  const cellOf = (value: number, axis: number): number =>
    Math.max(
      0,
      Math.min(
        cells[axis]! - 1,
        Math.floor((value - whole.least[axis]!) / edge),
      ),
    );
  const homes: Int32Array = Int32Array.from({ length: count }, (_, corner) =>
    (cellOf(positions[3 * corner]!, 0) * cells[1]! + cellOf(positions[3 * corner + 1]!, 1)) * cells[2]! +
    cellOf(positions[3 * corner + 2]!, 2));
  const starts: Int32Array = new Int32Array(
    cells[0]! * cells[1]! * cells[2]! + 1,
  );
  for (const home of homes) ++starts[home + 1]!;
  for (let cell: number = 1; cell < starts.length; ++cell)
    starts[cell]! += starts[cell - 1]!;
  const next: Int32Array = starts.slice();
  const sorted: Int32Array = new Int32Array(count);
  for (let corner: number = 0; corner < count; ++corner)
    sorted[next[homes[corner]!]!++] = corner;

  return {
    edge,
    within: (span, reach, take) => {
      if (!count) return;
      const [low, high]: [number[], number[]] = [
        span.least.map((value, axis) => cellOf(value - reach, axis)),
        span.most.map((value, axis) => cellOf(value + reach, axis)),
      ];
      for (let x: number = low[0]!; x <= high[0]!; ++x)
        for (let y: number = low[1]!; y <= high[1]!; ++y) {
          const row: number = (x * cells[1]! + y) * cells[2]!;
          for (
            let i: number = starts[row + low[2]!]!;
            i < starts[row + high[2]! + 1]!;
            ++i
          ) {
            const point: IAutoMovieVector3 = readCorner(positions, sorted[i]!);
            if (holdsPoint(span, point, reach)) take(sorted[i]!, point);
          }
        }
    },
  };
}

/** Corners for each cell of a surface whose corners lie evenly. */
const FILL: number = 4;

/** Edge of the cells of which about so many fill a box. An axis thinner than an edge takes no part. */
function edgeOf(widths: readonly number[], cells: number): number {
  const wide: number[] = widths.filter((width) => width > 0).sort(
    (a, b) => b - a,
  );
  while (wide.length > 0) {
    const edge: number = powBinary64(
      wide.reduce((product, width) => product * width, 1) / Math.max(1, cells),
      1 / wide.length,
    );
    if (wide.length === 1 || wide.at(-1)! >= edge) return edge;
    wide.pop();
  }
  return 1;
}
