import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { solidMeshPlanClear } from "./solidMeshPlanClear";

function chart(...points: AutoMovieVector2Tuple[]): ReadonlyMap<number, AutoMovieVector2Tuple> {
  return new Map<number, AutoMovieVector2Tuple>(points.map((point: AutoMovieVector2Tuple, id: number) => [id, point]));
}

describe("solidMeshPlanClear", () => {
  test("clears a diagonal with no other vertex or edge in its way", () => {
    const vertices = chart([0, 0], [4, 0]);
    assert.deepEqual(solidMeshPlanClear(vertices, [], { a: 0, b: 1, turn: 0 }, undefined), {
      success: true,
      value: true,
    });
  });

  test("refuses a diagonal whose endpoints coincide", () => {
    const vertices = chart([1, 1], [1, 1]);
    assert.deepEqual(solidMeshPlanClear(vertices, [], { a: 0, b: 1, turn: 0 }, undefined), {
      success: true,
      value: false,
    });
  });

  test("refuses a diagonal through a third vertex", () => {
    const vertices = chart([0, 0], [4, 0], [2, 0]);
    assert.deepEqual(solidMeshPlanClear(vertices, [], { a: 0, b: 1, turn: 0 }, undefined), {
      success: true,
      value: false,
    });
  });

  test("refuses a diagonal that an edge already holds", () => {
    const vertices = chart([0, 0], [4, 0]);
    assert.deepEqual(
      solidMeshPlanClear(vertices, [{ a: 1, b: 0, turn: 0 }], { a: 0, b: 1, turn: 0 }, undefined),
      { success: true, value: false },
    );
  });

  test("refuses a diagonal that an edge properly crosses", () => {
    const vertices = chart([0, 0], [4, 0], [2, -2], [2, 2]);
    assert.deepEqual(
      solidMeshPlanClear(vertices, [{ a: 2, b: 3, turn: 0 }], { a: 0, b: 1, turn: 0 }, undefined),
      { success: true, value: false },
    );
  });

  test("clears a diagonal that an edge leaves aside or only touches at an endpoint", () => {
    const aside = chart([0, 0], [4, 0], [2, 1], [2, 3]);
    assert.deepEqual(solidMeshPlanClear(aside, [{ a: 2, b: 3, turn: 0 }], { a: 0, b: 1, turn: 0 }, undefined), {
      success: true,
      value: true,
    });
    const touching = chart([0, 0], [4, 0], [2, 2]);
    assert.deepEqual(solidMeshPlanClear(touching, [{ a: 0, b: 2, turn: 0 }], { a: 0, b: 1, turn: 0 }, undefined), {
      success: true,
      value: true,
    });
  });

  test("reads a vertex's periodic images against the diagonal", () => {
    const vertices = chart([0, 0], [4, 0], [2, 10]);
    const candidate = { a: 0, b: 1, turn: 0 };
    assert.deepEqual(solidMeshPlanClear(vertices, [], candidate, undefined), { success: true, value: true });
    assert.deepEqual(solidMeshPlanClear(vertices, [], candidate, 10), { success: true, value: false });
  });
});
