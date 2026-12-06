import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHangBracedHold } from "./IHangBracedHold";
import { planHangBracedSame } from "./planHangBracedSame";

const HOLD: IHangBracedHold = {
  point: { x: 0, y: 2, z: 0.3 },
  normal: { x: 0, y: 0, z: -1 },
  along: { x: 1, y: 0, z: 0 },
  floor: false,
  kind: "grip",
  step: false,
  support: { kind: "prop", subject: "bar", point: "top" },
};

test("keeps the same hold across keys that do not step", () => {
  assert.equal(planHangBracedSame(HOLD, { ...HOLD, point: { x: 0, y: 2, z: 0.3000001 } }), true);
  assert.equal(
    planHangBracedSame({ ...HOLD, support: { kind: "ground" } }, { ...HOLD, support: { kind: "ground" } }),
    true,
  );
});

test("starts a new hold on a step or any change of kind, floor, support or frame", () => {
  assert.equal(planHangBracedSame(HOLD, { ...HOLD, step: true }), false);
  assert.equal(planHangBracedSame(HOLD, { ...HOLD, kind: "bear" }), false);
  assert.equal(planHangBracedSame(HOLD, { ...HOLD, floor: true }), false);
  assert.equal(planHangBracedSame(HOLD, { ...HOLD, support: { kind: "ground" } }), false);
  assert.equal(planHangBracedSame(HOLD, { ...HOLD, support: { kind: "prop", subject: "rail", point: "top" } }), false);
  assert.equal(planHangBracedSame(HOLD, { ...HOLD, support: { kind: "prop", subject: "bar", point: "end" } }), false);
  assert.equal(planHangBracedSame(HOLD, { ...HOLD, point: { x: 0, y: 2, z: 0.31 } }), false);
  assert.equal(planHangBracedSame(HOLD, { ...HOLD, normal: { x: 0, y: 1, z: 0 } }), false);
  assert.equal(planHangBracedSame(HOLD, { ...HOLD, along: { x: 0, y: 0, z: 1 } }), false);
});
