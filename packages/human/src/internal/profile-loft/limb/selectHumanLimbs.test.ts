import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { reflectHumanJoints } from "../reflectHumanJoints";
import { selectHumanLimbs } from "./selectHumanLimbs";

test("one edited joint selects only its own limb and the end it carries", (): void => {
  const same = { arm: false, hand: false, leg: false, foot: false };
  for (const [part, change] of [
    ["Eye", same], ["Foot", { ...same, leg: true, foot: true }], ["Hand", { ...same, arm: true, hand: true }],
    ["MiddleProximal", { ...same, hand: true }], ["Toe2Proximal", { ...same, foot: true }],
  ] as const) {
    const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = {
      [`left${part}`]: [32, 10, 0], [`right${part}`]: [-32 - 1 / 0x40000, 10, 0],
    };
    const mirror = reflectHumanJoints(joints);
    assert.ok(mirror);
    assert.deepEqual(selectHumanLimbs(joints, mirror, false), change);
    assert.deepEqual(selectHumanLimbs(joints, mirror, false, { fingers: {}, toes: {} }), change);
  }
  assert.deepEqual(selectHumanLimbs({}, null, true), { ...same, hand: true });
  assert.deepEqual(selectHumanLimbs({}, null, false), same);
});
