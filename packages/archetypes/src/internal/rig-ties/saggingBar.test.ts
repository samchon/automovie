import assert from "node:assert/strict";
import { test } from "vitest";

import { saggingBar } from "./saggingBar";

test("gives in the middle by its own channel, or by a joint that goes as far", (): void => {
  const free = saggingBar<never>({ part: "bar-left", name: "barLeft", start: 0.2, span: 2, sag: 0.05 });
  assert.deepEqual(free.channels, [{ id: "barLeftSag", unit: "m", range: { least: 0, most: 0.05 }, rest: 0 }]);
  assert.deepEqual(free.bend.by, { coordinate: { of: "barLeftSag" }, full: 0.05 });
  assert.deepEqual([free.bend.part, free.bend.start, free.bend.length, free.bend.sag, free.bend.held], ["bar-left", 0.2, 2, 0.05, "both"]);

  const driven = saggingBar<never>({ part: "slat", span: 1, sag: 0.03, by: "trunkGive" });
  assert.deepEqual(driven.channels, []);
  assert.deepEqual(driven.bend.by, { coordinate: { of: "trunkGive" }, full: 0.03 });
});

test("runs a wire straight from each support to the load", (): void => {
  const { bend } = saggingBar<never>({ part: "wire", span: 4, sag: 0.2, wire: true });
  assert.equal(bend.halvings, 1);
  assert.deepEqual(bend.longest, { operator: "*", left: 0.5, right: 4 });
});
