import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeBoxCorners } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeBoxCorners";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ofConvexCellArchetype } from "./ofConvexCellArchetype";

test("derives an off-centre box's volume, centroid and per-kilogram principal moments", (): void => {
  // A 2 by 3 by 4 m box: (b^2 + c^2) / 12 per kilogram about each centroidal axis.
  const cell = ofConvexCellArchetype(archetypeBoxCorners({ x: 2, y: 3, z: 4 }, { x: 0.5, y: -0.25, z: 1.25 }));
  assert.ok(nclose(cell.volume, 24, 1e-12));
  near(cell.centroid, { x: 0.5, y: -0.25, z: 1.25 });
  assert.deepEqual(
    [cell.unit.x, cell.unit.y, cell.unit.z].map((moment: number): number => Math.round(moment * 1e9) / 1e9).sort(),
    [13 / 12, 20 / 12, 25 / 12].map((moment: number): number => Math.round(moment * 1e9) / 1e9).sort(),
  );
  assert.equal(cell.geometry.type, "mesh");
});

test("keeps its own copy of the caller's corners", (): void => {
  const corners: IAutoMovieVector3[] = archetypeBoxCorners({ x: 1, y: 1, z: 1 });
  const cell = ofConvexCellArchetype(corners);
  corners[0]!.x += 1000;
  corners.push({ x: -1000, y: -1000, z: -1000 });
  assert.deepEqual(cell.points, archetypeBoxCorners({ x: 1, y: 1, z: 1 }));
  assert.ok(nclose(cell.volume, 1, 1e-12));
});

test("refuses empty, single and coplanar corners", (): void => {
  for (const corners of [
    [],
    [{ x: 0, y: 0, z: 0 }],
    [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 1, z: 0 },
    ],
  ])
    assert.throws(() => ofConvexCellArchetype(corners), Error, `${corners.length} corners`);
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    vclose(actual, expected, 1e-12),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
