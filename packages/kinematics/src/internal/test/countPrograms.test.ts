import { AutoMovieGeometrySparseQuadratic } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { countPrograms } from "./countPrograms";

/** The nearest point of a box to a wish, with a free row that the solver leaves out. */
const HESSIAN: AutoMovieGeometrySparseQuadratic.IMatrix = { rows: 2, columns: 2, start: [0, 1, 2], index: [0, 1], value: [1, 1] };
const CONSTRAINTS: AutoMovieGeometrySparseQuadratic.IMatrix = { rows: 3, columns: 2, start: [0, 2, 3], index: [0, 2, 1], value: [1, 1, 1] };

const problem = (x: number, z: number, upper: number): AutoMovieGeometrySparseQuadratic.IProblem => ({
  hessian: HESSIAN,
  linear: [-x, -z],
  constraints: CONSTRAINTS,
  lower: [-1, -1, -Infinity],
  upper: [1, upper, Infinity],
});

test("a preparation checks each entry of its patterns once and solves nothing, and each solve counts as one", (): void => {
  const { value: prepared, programs, checks } = countPrograms(() =>
    AutoMovieGeometrySparseQuadratic.prepare({ hessian: HESSIAN, constraints: CONSTRAINTS }));
  assert.equal(programs, 0);
  // Two sizes, two columns and the entries of each pattern.
  assert.equal(checks, 2 + 2 + 2 + (2 + 2 + 3));
  let total: number = 0;
  // New wishes, the same one again, other bounds, bounds without an end and bounds that contradict each other.
  for (const [x, z, upper] of [[2, 0, 1], [0, 2, 1], [0, 2, 1], [0, 2, 0.5], [0, 2, Infinity], [3, 0, 1]] as const) {
    const one = countPrograms(() => prepared.solve(problem(x, z, upper)));
    assert.equal(one.value.success, true);
    assert.deepEqual([one.programs, one.checks], [1, 0], `${x}, ${z}, ${upper}`);
    total += one.programs;
  }
  assert.equal(total, 6);
  const refused = countPrograms(() => prepared.solve(problem(0, 0, -2)));
  assert.equal(refused.value.success, false);
  assert.equal(refused.programs, 0);
});

test("an act inside another counts for both", (): void => {
  const { value, programs } = countPrograms(() => {
    const prepared = AutoMovieGeometrySparseQuadratic.prepare({ hessian: HESSIAN, constraints: CONSTRAINTS });
    prepared.solve(problem(2, 0, 1));
    return countPrograms(() => prepared.solve(problem(0, 2, 1))).programs;
  });
  assert.deepEqual([value, programs], [1, 2]);
});
