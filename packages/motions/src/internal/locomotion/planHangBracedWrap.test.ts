import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { planHangBracedWrap } from "./planHangBracedWrap";

test("wraps degrees by whole turns into one turn about zero", () => {
  assert.equal(planHangBracedWrap(0), 0);
  assert.equal(planHangBracedWrap(90), 90);
  assert.equal(planHangBracedWrap(270), -90);
  assert.equal(planHangBracedWrap(-270), 90);
  assert.equal(planHangBracedWrap(725), 5);
  assert.equal(planHangBracedWrap(-725), -5);
});

test("reads a half turn either way as -180", () => {
  assert.equal(planHangBracedWrap(180), -180);
  assert.equal(planHangBracedWrap(-180), -180);
  assert.equal(planHangBracedWrap(540), -180);
});
