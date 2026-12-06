import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { withinFurnishingRect } from "./withinFurnishingRect";

const ROOM = { minX: 0, maxX: 4, minZ: 0, maxZ: 3 };

test("admits a box against the walls and refuses one past any wall by more than a nanometre", (): void => {
  assert.equal(withinFurnishingRect({ minX: 0, maxX: 4, minZ: 0, maxZ: 3 }, ROOM), true);
  assert.equal(withinFurnishingRect({ minX: -1e-10, maxX: 1, minZ: 0, maxZ: 1 }, ROOM), true);
  for (const box of [
    { minX: -1e-8, maxX: 1, minZ: 0, maxZ: 1 },
    { minX: 3, maxX: 4.1, minZ: 0, maxZ: 1 },
    { minX: 1, maxX: 2, minZ: -0.5, maxZ: 1 },
    { minX: 1, maxX: 2, minZ: 2, maxZ: 3.5 },
  ])
    assert.equal(withinFurnishingRect(box, ROOM), false, JSON.stringify(box));
});
