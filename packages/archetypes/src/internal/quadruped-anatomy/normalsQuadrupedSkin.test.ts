import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { normalsQuadrupedSkin } from "./normalsQuadrupedSkin";

function normal(normals: readonly number[], vertex: number): [number, number, number] {
  return [normals[3 * vertex]!, normals[3 * vertex + 1]!, normals[3 * vertex + 2]!];
}

function near(actual: readonly number[], expected: readonly number[], label: string): void {
  assert.ok(actual.every((value: number, k: number): boolean => nclose(value, expected[k]!, 1e-15)), `${label}: ${actual.join(", ")}, ${expected.join(", ")} expected`);
}

describe("normalsQuadrupedSkin", (): void => {
  test("faces a counter-clockwise floor quad straight up at every corner", (): void => {
    // Seen from +Y, (0,0,0) -> (0,0,1) -> (1,0,0) turns counter-clockwise: (0,0,1) x (1,0,0) = (0,1,0).
    const normals: number[] = normalsQuadrupedSkin({
      positions: [0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 1],
      indices: [0, 1, 2, 2, 1, 3],
    });
    for (let vertex: number = 0; vertex < 4; ++vertex) near(normal(normals, vertex), [0, 1, 0], `corner ${vertex}`);
  });

  test("weights each face meeting at a vertex by its area", (): void => {
    // A floor triangle of area 1 (normal +Y) and a wall triangle of area 1/2 (normal +X) share the edge from (0,0,0) to (0,0,1).
    // Their cross products are (0,2,0) and (1,0,0), so the shared corners point along (1,2,0) / sqrt(5).
    const normals: number[] = normalsQuadrupedSkin({
      positions: [0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 1, 0],
      indices: [0, 1, 2, 0, 3, 1],
    });
    const shared: [number, number, number] = [1 / Math.sqrt(5), 2 / Math.sqrt(5), 0];
    near(normal(normals, 0), shared, "shared corner at the origin");
    near(normal(normals, 1), shared, "shared corner along +Z");
    near(normal(normals, 2), [0, 1, 0], "floor-only corner");
    near(normal(normals, 3), [1, 0, 0], "wall-only corner");
  });

  test("leaves a vertex of only a collapsed face at a zero normal rather than dividing by zero", (): void => {
    const normals: number[] = normalsQuadrupedSkin({
      positions: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
      indices: [0, 1, 2],
    });
    assert.deepEqual(normals, [0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });
});
