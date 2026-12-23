import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { witnessSolidChartTriangle } from "./witnessSolidChartTriangle";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";

test("periodic witnesses keep the closed bounds of the lifted triangle", (): void => {
  const base: IAutoMovieSolidMeshConstraints.ISegment = { a: 0, b: 1, turn: 0 };
  const across: IAutoMovieSolidMeshConstraints.ISegment = { a: 2, b: 3, turn: 0 };
  const period: number = 4;
  for (const y of [4.5, 5, 5 + 2 ** -50]) {
    const vertices: Map<number, AutoMovieVector2Tuple> = new Map([
      [0, [0, 0]], [1, [2, 0]], [2, [-1, y]], [3, [3, y]],
    ]);
    assert.deepEqual(
      witnessSolidChartTriangle(vertices, [base, across], base, [1, 1], period),
      { success: true, value: y > 5 },
    );
  }
});
