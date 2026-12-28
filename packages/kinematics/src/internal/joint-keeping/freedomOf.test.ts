import assert from "node:assert/strict";
import { test } from "vitest";

import { BALL_AND_SLIDE_RIG } from "../test/BALL_AND_SLIDE_RIG";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { freedomOf } from "./freedomOf";

test.each([16, 32])("reading freedoms through %i joints visits each declaration once", (count) => {
  const chain = drawChain("reach", Array.from({ length: count }, (_, index) => ({
    length: 0.25, freedom: { speed: index + 1 },
  })));
  const { staging } = stateBodies({ bodies: [{ rig: chain }], statements: [] });
  const { rig } = staging.bodies[0]!;
  let reads = 0;
  const joints = new Proxy(chain.joints!, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const seen = { ...rig, rig: { ...chain, joints } };
  for (let index = count - 1; index >= 0; --index)
    assert.equal(freedomOf(seen, index)?.speed, index + 1);
  assert.equal(reads, count);
});

test("the second axis, both swings, twist and a channel keep their declared freedoms", () => {
  const lamp = { ...BALL_AND_SLIDE_RIG, channels: [{ id: "level", unit: "share" as const, range: null, rest: 0 }] };
  const { staging } = stateBodies({ bodies: [{ rig: lamp }], statements: [] });
  const { rig } = staging.bodies[0]!;
  const rail = lamp.joints![0]!.motion;
  const neck = lamp.joints![1]!.motion;
  assert.ok(rail.type === "axes" && neck.type === "ball");
  const expected = [...rail.axes, neck.x, neck.y, neck.twist, null];
  assert.equal(rig.coordinates.length, expected.length);
  for (const [index, freedom] of expected.entries())
    assert.equal(freedomOf(rig, index), freedom);
  assert.equal(freedomOf({ ...rig, rig: { ...lamp, joints: [] } }, 0), null);
});
