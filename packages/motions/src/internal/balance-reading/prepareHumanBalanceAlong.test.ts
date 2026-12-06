import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBalanceAlong } from "./prepareHumanBalanceAlong";

const feet: readonly IAutoMovieVector3[] = [
  { x: 4, y: 1, z: 2 },
  { x: 0, y: 3, z: 0 },
  { x: 4, y: 2, z: 0 },
  { x: 0, y: 4, z: 2 },
];

test("measures the distance to the support edge along a nonunit heading", () => {
  const along = prepareHumanBalanceAlong(feet, { x: 2, y: 8, z: 0 });
  const against = prepareHumanBalanceAlong(feet, { x: -2, y: 0, z: 0 });
  const centre = { x: 1, y: 9, z: 1 };

  assert.equal(along(centre), 3);
  assert.equal(against(centre), 1);
});

test("reports a signed distance outside the hull and no exit for a missed hull", () => {
  const along = prepareHumanBalanceAlong(feet, { x: 1, y: 0, z: 0 });

  assert.equal(along({ x: -2, y: 0, z: 1 }), -6);
  assert.equal(along({ x: 5, y: 0, z: 1 }), -1);
  assert.equal(along({ x: 1, y: 0, z: 3 }), -Infinity);
});
