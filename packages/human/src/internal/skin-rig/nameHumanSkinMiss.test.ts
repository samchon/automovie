import assert from "node:assert/strict";
import { test } from "vitest";

import { nameHumanSkinMiss } from "./nameHumanSkinMiss";

test("a limited offset or normal alone names the residual and the affected skin", () => {
  const base = { load: 0, stretched: false, leaned: false, flat: 0 };
  const shift = nameHumanSkinMiss("body", { ...base, short: 0.0005 });
  assert.equal(shift.path, "$skin.body");
  assert.equal(shift.severity, "warning");
  assert.match(shift.reason, /0\.5 mm/);
  const normal = nameHumanSkinMiss("lining", { ...base, dulled: 0.125 });
  assert.equal(normal.path, "$skin.lining");
  assert.match(normal.reason, /unit normal.*0\.125/);
  assert.doesNotMatch(normal.reason, / mm/);
});

test("contact shares the greatest displacement shortfall and keeps normal change unitless", () => {
  const miss = { load: 0, stretched: false, leaned: false, flat: 0, short: 0.00125, dulled: 0.25 };
  const warning = nameHumanSkinMiss("body", miss);
  assert.equal(warning.value, miss);
  assert.equal(warning.path, "$skin.body");
  assert.equal(warning.severity, "warning");
  assert.match(warning.reason, /greatest shortfall.*contact push.*1\.25 mm/);
  assert.match(warning.reason, /unit normal.*0\.25/);
  assert.doesNotMatch(warning.reason, /0\.25 mm|limited rest offset/);
});

test("unknown contact depth stays distinct from a measured gap", () => {
  const warning = nameHumanSkinMiss("body", {
    load: 0, stretched: false, leaned: false, flat: 0, short: Infinity,
  });
  assert.match(warning.reason, /contact depth could not be measured/);
  assert.doesNotMatch(warning.reason, /Infinity| mm/);
});
