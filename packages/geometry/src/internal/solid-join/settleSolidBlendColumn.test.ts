import type { IAutoMovieConstructionPatch } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieBlendColumn } from "../../geometry/solid/IAutoMovieBlendColumn";
import type { IAutoMovieBlendCrossJet } from "../../geometry/solid/IAutoMovieBlendCrossJet";
import { settleSolidBlendColumn } from "./settleSolidBlendColumn";

const ORDERS: readonly IAutoMovieConstructionPatch.Keep[] = ["position", "tangent", "curvature"];

/** One polynomial for each axis, by its coefficients of rising power. */
const AXES: readonly (readonly number[])[] = [
  [3, -2, 5, 7, -4, 1.5],
  [-1, 4, -6, 2, 3, -2.5],
  [0, 1, 2, -3, 5, 0.5],
];

/** The three polynomials cut at a degree, read at 0 or 1 by the power rule. */
function jet(degree: number, w: 0 | 1): IAutoMovieBlendCrossJet {
  function read(derivative: number): [number, number, number] {
    const [x, y, z] = AXES.map((axis) =>
      axis.slice(0, degree + 1).reduce((sum, coefficient, power) => {
        if (power < derivative || (w === 0 && power > derivative)) return sum;
        let factor: number = 1;
        for (let k: number = 0; k < derivative; ++k) factor *= power - k;
        return sum + coefficient * factor;
      }, 0),
    );
    return [x!, y!, z!];
  }
  return { point: read(0), first: read(1), second: read(2) };
}

describe("settleSolidBlendColumn", () => {
  test("gives each free derivative the value of the least polynomial through what is kept", (): void => {
    for (const [atStart, host] of ORDERS.entries())
      for (const [atEnd, part] of ORDERS.entries()) {
        const degree: number = atStart + atEnd + 1;
        const expected: IAutoMovieBlendColumn = { start: jet(degree, 0), end: jet(degree, 1) };
        function spoil(side: IAutoMovieBlendCrossJet, order: number): IAutoMovieBlendCrossJet {
          return {
            point: side.point,
            first: order >= 1 ? side.first : [90, 91, 92],
            second: order >= 2 ? side.second : [93, 94, 95],
          };
        }
        const settled: IAutoMovieBlendColumn = settleSolidBlendColumn(
          { start: spoil(expected.start, atStart), end: spoil(expected.end, atEnd) },
          { host, part },
        );
        for (const side of ["start", "end"] as const)
          for (const field of ["point", "first", "second"] as const)
            for (const axis of [0, 1, 2] as const)
              assert.ok(
                Math.abs(settled[side][field][axis] - expected[side][field][axis]) < 1e-12,
                `${host} to ${part}, ${side}.${field}[${axis}]`,
              );
      }
  });

  test("returns a column with both curvatures as it is", (): void => {
    const column: IAutoMovieBlendColumn = { start: jet(5, 0), end: jet(5, 1) };
    assert.equal(settleSolidBlendColumn(column, { host: "curvature", part: "curvature" }), column);
  });
});
