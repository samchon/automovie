import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { appendGjkSimplex } from "./appendGjkSimplex";
import { createGjkSimplex } from "./createGjkSimplex";
import type { IGjkSimplex } from "./IGjkSimplex";
import { reduceGjkSimplex } from "./reduceGjkSimplex";

function simplexOf(points: readonly (readonly [number, number, number])[]): IGjkSimplex {
  const simplex = createGjkSimplex();
  for (const [x, y, z] of points) appendGjkSimplex(simplex, x, y, z);
  return simplex;
}

/** The slots of the feature that holds the nearest point. */
function kept(simplex: IGjkSimplex): number[] {
  return [...simplex.kept.subarray(0, simplex.keptCount)];
}

function closest(simplex: IGjkSimplex): number[] {
  return [simplex.closestX, simplex.closestY, simplex.closestZ];
}

describe("reduceGjkSimplex", () => {
  it("keeps a segment whose interior holds the nearest point, with its weights", () => {
    const simplex = simplexOf([[1, -1, 0], [1, 3, 0]]);
    assert.equal(reduceGjkSimplex(simplex), true);
    assert.deepEqual(closest(simplex), [1, 0, 0]);
    assert.equal(simplex.count, 2);
    assert.deepEqual([...simplex.weights.subarray(0, 2)], [0.75, 0.25]);
  });

  it("cuts a segment to the endpoint nearest the origin", () => {
    const simplex = simplexOf([[2, 0, 0], [1, 0, 0]]);
    reduceGjkSimplex(simplex);
    assert.deepEqual(closest(simplex), [1, 0, 0]);
    assert.equal(simplex.count, 1);
    assert.deepEqual([...simplex.points.subarray(0, 3)], [1, 0, 0]);
    assert.deepEqual(kept(simplex), [1]);
  });

  it("keeps a triangle whose face holds the projection, with barycentric weights summing to one", () => {
    const simplex = simplexOf([[1, -1, -1], [1, 2, -1], [1, -1, 2]]);
    reduceGjkSimplex(simplex);
    assert.deepEqual(closest(simplex), [1, 0, 0]);
    assert.equal(simplex.count, 3);
    const [u, v, w] = simplex.weights;
    assert.ok(Math.abs(u! + v! + w! - 1) <= 1e-15);
    // (1, 0, 0) = u a + v b + w c with v = w = 1/3.
    assert.ok(Math.abs(v! - 1 / 3) <= 1e-15 && Math.abs(w! - 1 / 3) <= 1e-15);
  });

  it("cuts a triangle to its vertex or edge region, Ericson 5.1.5", () => {
    const vertex = simplexOf([[2, 1, 0], [1, 0, 0], [2, -1, 0]]);
    reduceGjkSimplex(vertex);
    assert.deepEqual(closest(vertex), [1, 0, 0]);
    assert.equal(vertex.count, 1);
    const edge = simplexOf([[1, -1, 0], [1, 1, 0], [3, 0, 0]]);
    reduceGjkSimplex(edge);
    assert.deepEqual(closest(edge), [1, 0, 0]);
    assert.equal(edge.count, 2);
    assert.deepEqual(kept(edge), [0, 1]);
  });

  it("reduces a tetrahedron to its face nearest the origin", () => {
    const simplex = simplexOf([[1, -1, -1], [1, 2, -1], [1, -1, 2], [3, 0, 0]]);
    assert.equal(reduceGjkSimplex(simplex), true);
    assert.deepEqual(closest(simplex), [1, 0, 0]);
    assert.equal(simplex.count, 3);
    assert.deepEqual(kept(simplex).sort(), [0, 1, 2]);
  });

  it("refuses, unchanged, a tetrahedron that holds the origin", () => {
    const simplex = simplexOf([[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]]);
    const before = [...simplex.points];
    assert.equal(reduceGjkSimplex(simplex), false);
    assert.equal(simplex.count, 4);
    assert.deepEqual([...simplex.points], before);
  });

  it("reads the nearest face of a tetrahedron that holds the origin where the boundary is asked for", () => {
    // The face z = -0.25 is the nearest; the origin projects into it.
    const simplex = simplexOf([[1, 1, -0.25], [-1, 1, -0.25], [0, -1, -0.25], [0, 0, 1]]);
    assert.equal(reduceGjkSimplex(simplex), false);
    assert.equal(reduceGjkSimplex(simplex, true), true);
    assert.deepEqual(closest(simplex), [0, 0, -0.25]);
    assert.equal(simplex.count, 3);
    assert.deepEqual(kept(simplex).sort(), [0, 1, 2]);
  });
});
