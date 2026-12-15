import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { solidMeshConstraintsSplit } from "./solidMeshConstraintsSplit";

describe("solidMeshConstraintsSplit", () => {
  const period: number = 8;

  test("splits a lifted crossing only when its shared vertex is supplied", (): void => {
    const chart: Map<number, AutoMovieVector2Tuple> = new Map([
      [0, [0, 7]],
      [1, [2, 1]],
      [2, [0, 0]],
      [3, [2, 0]],
    ]);
    const constraints: Parameters<typeof solidMeshConstraintsSplit>[1] = [
      { a: 0, b: 1, turn: 1 },
      { a: 2, b: 3, turn: 0 },
    ];

    const missing = solidMeshConstraintsSplit(chart, constraints, period);
    assert(!missing.success);
    assert.equal(readGeometryFailureReason(missing), "subconstraints 0 and 1 cross without a supplied shared vertex");

    const supplied: Map<number, AutoMovieVector2Tuple> = new Map(chart);
    supplied.set(4, [1, 0]);
    const split = solidMeshConstraintsSplit(supplied, constraints, period);
    assert(split.success, split.success ? undefined : readGeometryFailureReason(split));
    assert.deepEqual(split.value, [
      { a: 0, b: 4, turn: 1, sources: [0] },
      { a: 1, b: 4, turn: 0, sources: [0] },
      { a: 2, b: 4, turn: 0, sources: [1] },
      { a: 3, b: 4, turn: 0, sources: [1] },
    ]);
  });

  test("preserves lexicographically first crossing error under sweep-and-prune ordering", (): void => {
    // Subconstraint pair (0, 1) sits at higher x than pair (2, 3), so minX
    // sweep meets (2, 3) first but must still report (0, 1).
    const chart: Map<number, AutoMovieVector2Tuple> = new Map([
      [0, [10, 0]],
      [1, [12, 2]],
      [2, [10, 2]],
      [3, [12, 0]],
      [4, [0, 0]],
      [5, [2, 2]],
      [6, [0, 2]],
      [7, [2, 0]],
    ]);
    const constraints: Parameters<typeof solidMeshConstraintsSplit>[1] = [
      { a: 0, b: 1, turn: 0 },
      { a: 2, b: 3, turn: 0 },
      { a: 4, b: 5, turn: 0 },
      { a: 6, b: 7, turn: 0 },
    ];
    const refusal: ReturnType<typeof solidMeshConstraintsSplit> =
      solidMeshConstraintsSplit(chart, constraints, period);
    assert(!refusal.success);
    assert.equal(
      readGeometryFailureReason(refusal),
      "subconstraints 0 and 1 cross without a supplied shared vertex",
    );
  });
});
