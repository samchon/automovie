import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHandPlace } from "./IHandPlace";
import { handPlace } from "./handPlace";

const PLACE: IHandPlace = {
  out: 0.5, outMetres: 0.1, up: 0.2, upMetres: -0.03, ahead: 1,
  fingers: { x: -0.4, y: 1, z: 0 }, palm: { x: -1, y: 0, z: 0.5 },
};

test("one place serves both hands: everything sideways turns over and nothing else does", () => {
  const left = handPlace("left", PLACE);
  const right = handPlace("right", PLACE);
  assert.deepEqual(left.x, { shares: { shoulderHalfWidth: 0.5 }, metres: 0.1 });
  assert.deepEqual(right.x, { shares: { shoulderHalfWidth: -0.5 }, metres: -0.1 });
  assert.deepEqual(left.y, { shares: { forearm: 0.2 }, metres: -0.03 });
  assert.deepEqual([right.y, right.z], [left.y, left.z]);
  assert.deepEqual(left.facing, { z: { x: -0.4, y: 1, z: 0 }, y: { x: -1, y: 0, z: 0.5 } });
  assert.deepEqual(right.facing, { z: { x: 0.4, y: 1, z: 0 }, y: { x: 1, y: 0, z: 0.5 } });
});

test("a fingertip and a fist point along the fingers, a palm and a pad face the palm's way", () => {
  const fingers = { x: -0.4, y: 1, z: 0 };
  const palm = { x: -1, y: 0, z: 0.5 };
  for (const surface of ["indexTip", "fist"] as const)
    assert.deepEqual(handPlace("left", PLACE, surface).facing, { y: fingers, z: palm, exact: "y" });
  for (const surface of ["palm", "indexPad"] as const)
    assert.deepEqual(handPlace("left", PLACE, surface).facing, { z: fingers, y: palm });
});

test("a place from the acting side's own landmark is measured from it on every axis", () => {
  const { fingers, palm } = PLACE;
  const place = handPlace("right", { from: { side: "ear" }, out: 1, fingers, palm });
  const from = { type: "site", site: "earRight" };
  assert.deepEqual([place.x, place.y, place.z], [
    { from, shares: { shoulderHalfWidth: -1 } }, { from }, { from },
  ]);
});
