import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addBuildingSlabCut } from "./addBuildingSlabCut";
import { draftBuildingRegion } from "./draftBuildingRegion";

const SLAB = draftBuildingRegion({ type: "rectangle", value: { x: 0, z: 0, width: 6, depth: 4 } }, "slab");

test("adds the cut as a hole, removing its area and keeping the outer bounds", (): void => {
  const cut = addBuildingSlabCut(
    SLAB,
    [
      { x: 1, z: 1 },
      { x: 2, z: 1 },
      { x: 2, z: 3 },
      { x: 1, z: 3 },
    ],
    "stair.ceiling",
  );
  assert.equal(cut.rings.length, 2);
  assert.deepEqual(cut.bounds, [0, 0, 6, 4]);
  assert.ok(nclose(cut.region.area, 24 - 2, 1e-12));
});

test("keeps earlier holes when cutting again", (): void => {
  const once = addBuildingSlabCut(
    SLAB,
    [
      { x: 1, z: 1 },
      { x: 2, z: 1 },
      { x: 2, z: 2 },
      { x: 1, z: 2 },
    ],
    "first",
  );
  const twice = addBuildingSlabCut(
    once,
    [
      { x: 4, z: 1 },
      { x: 5, z: 1 },
      { x: 5, z: 3 },
      { x: 4, z: 3 },
    ],
    "second",
  );
  assert.equal(twice.rings.length, 3);
  assert.ok(nclose(twice.region.area, 24 - 1 - 2, 1e-12));
});

test("refuses a cut that is not strictly inside the slab, at the given path", (): void => {
  assert.throws(
    () =>
      addBuildingSlabCut(
        SLAB,
        [
          { x: 5, z: 1 },
          { x: 7, z: 1 },
          { x: 7, z: 2 },
          { x: 5, z: 2 },
        ],
        "stair.floor",
      ),
    /^Error: stair\.floor: /,
  );
});
