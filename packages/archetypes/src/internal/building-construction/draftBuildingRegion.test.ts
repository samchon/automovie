import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { draftBuildingRegion } from "./draftBuildingRegion";

test("drafts a rectangle with its bounds, area and center anchor", (): void => {
  const region = draftBuildingRegion({ type: "rectangle", value: { x: 1, z: 2, width: 4, depth: 3 } }, "room");
  assert.deepEqual(region.bounds, [1, 2, 5, 5]);
  assert.deepEqual(region.anchor, { x: 3, y: 3.5 });
  assert.ok(nclose(region.region.area, 12, 1e-12));
  assert.equal(region.rings.length, 1);
  assert.equal(region.rings[0]?.length, 4);
});

test("refuses a rectangle without positive size at its path", (): void => {
  assert.throws(
    () => draftBuildingRegion({ type: "rectangle", value: { x: 0, z: 0, width: 0, depth: 3 } }, "room"),
    /^Error: room\.width must be positive$/,
  );
  assert.throws(
    () => draftBuildingRegion({ type: "rectangle", value: { x: 0, z: 0, width: 2, depth: -1 } }, "room"),
    /^Error: room\.depth must be positive$/,
  );
});

test("drafts a holed polygon with outer ring first and an anchor in its interior", (): void => {
  const region = draftBuildingRegion(
    {
      type: "polygon",
      value: {
        vertices: [
          { x: 0, z: 0 },
          { x: 6, z: 0 },
          { x: 6, z: 6 },
          { x: 0, z: 6 },
        ],
        holes: [
          [
            { x: 2, z: 2 },
            { x: 4, z: 2 },
            { x: 4, z: 4 },
            { x: 2, z: 4 },
          ],
        ],
      },
    },
    "court",
  );
  assert.deepEqual(region.bounds, [0, 0, 6, 6]);
  assert.equal(region.rings.length, 2);
  assert.ok(nclose(region.region.area, 36 - 4, 1e-12));
  const { x, y } = region.anchor;
  assert.ok(x > 0 && x < 6 && y > 0 && y < 6, JSON.stringify(region.anchor));
  assert.ok(!(x >= 2 && x <= 4 && y >= 2 && y <= 4), JSON.stringify(region.anchor));
});

test("prefixes a triangulation refusal with the footprint path", (): void => {
  assert.throws(
    () =>
      draftBuildingRegion(
        {
          type: "polygon",
          value: {
            vertices: [
              { x: 0, z: 0 },
              { x: 1, z: 0 },
            ],
          },
        },
        "yard",
      ),
    /^Error: yard: /,
  );
});
