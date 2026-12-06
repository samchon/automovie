import type { IAutoMoviePlantingPlacement } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { crowded } from "./crowded";

const origin: IAutoMoviePlantingPlacement = {
  id: "bed#0",
  slot: 0,
  translation: { x: 0, y: 5, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

test("finds a member strictly inside the squared spacing on the ground plane", () => {
  // 0.5^2 + 0.5^2 = 0.5 < 1; height is ignored.
  assert.equal(crowded([origin], 1, 0.5, 0.5), true);
});

test("admits a member exactly at the spacing or farther", () => {
  assert.equal(crowded([origin], 1, 1, 0), false);
  assert.equal(crowded([origin], 1, 0, -2), false);
});

test("finds nothing among no members", () => {
  assert.equal(crowded([], 1, 0, 0), false);
});
