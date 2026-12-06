import { AutoMovieEngineFraming } from "@automovie/engine";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildingRegionModel } from "./buildingRegionModel";

test("extrudes the outer ring to a slab of the given depth with the plan's extent", (): void => {
  const model = buildingRegionModel(
    "house/slab",
    "slab",
    [
      [
        { x: 0, y: 0 },
        { x: 4, y: 0 },
        { x: 4, y: 3 },
        { x: 0, y: 3 },
      ],
    ],
    0.2,
    "#808080",
  );
  assert.equal(model.id, "house/slab");
  assert.equal(model.parts.length, 1);
  assert.equal(model.parts[0]?.geometry.type, "mesh");
  const extent = AutoMovieEngineFraming.computeModelRestExtent(model);
  assert.ok(extent);
  const sizes: number[] = [extent.max.x - extent.min.x, extent.max.y - extent.min.y, extent.max.z - extent.min.z].sort(
    (a: number, b: number): number => a - b,
  );
  assert.ok(nclose(sizes[0] ?? NaN, 0.2, 1e-12) && nclose(sizes[1] ?? NaN, 3, 1e-12) && nclose(sizes[2] ?? NaN, 4, 1e-12), JSON.stringify(sizes));
});
