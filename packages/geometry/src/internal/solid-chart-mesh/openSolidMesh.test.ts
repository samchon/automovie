import assert from "node:assert/strict";
import { test } from "vitest";

import { openSolidMesh } from "./openSolidMesh";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";

test("face publication pairs a diagonal exactly twice and retains boundary order", (): void => {
  const chart: Map<number, [number, number]> = new Map([
    [0, [0, 0]], [1, [1, 0]], [2, [1, 1]], [3, [0, 1]],
  ]);
  const boundary: IAutoMovieSolidMeshConstraints.IEdge[] = [0, 1, 2, 3].map(
    (a: number) => ({ a, b: (a + 1) % 4, turn: 0, sources: [a] }),
  );
  const a: IAutoMovieSolidMeshPlan.ITriangle = { vertices: [0, 1, 2], lifts: [0, 0, 0] };
  const b: IAutoMovieSolidMeshPlan.ITriangle = { vertices: [0, 2, 3], lifts: [0, 0, 0] };
  const read = (...triangles: IAutoMovieSolidMeshPlan.ITriangle[]): ReturnType<typeof openSolidMesh> =>
    openSolidMesh(chart, triangles, boundary, 0, 4, 0, 1, undefined, "surfaces.plane");
  const result: ReturnType<typeof openSolidMesh> = read(a, b);
  assert.ok(result.success && !result.value.partial);
  assert.deepEqual(result.value.cycles.map((cycle) => cycle.vertices), [[0, 1, 2, 3]]);
  for (const invalid of [read(a, a), read(a, b, a)]) {
    assert.ok(!invalid.success);
    assert.match(invalid.errors[0]!.reason, /incidence/);
  }
  const conflict: ReturnType<typeof openSolidMesh> = read(a, b, { ...b, lifts: [0, 1, 1] });
  assert.ok(!conflict.success);
  assert.match(conflict.errors[0]!.reason, /distinct cover/);
});
