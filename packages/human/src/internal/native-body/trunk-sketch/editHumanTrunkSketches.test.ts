import assert from "node:assert/strict";
import { test } from "vitest";

import type { HumanTrunkSketch } from "./HumanTrunkSketch";
import { editHumanTrunkSketches } from "./editHumanTrunkSketches";

const hip: HumanTrunkSketch = ["pelvis", 0, 90, -80, [10, 145], [0.5, 0.6], [0.4, 0.5]];
const chest: HumanTrunkSketch = ["thorax", -40, 70, -90, [12, 150], [0.5, 0.5], [0.4, 0.5]];

test("replacing a local contour leaves its material address and other ports intact", () => {
  const flank: [number, number] = [15, 148];
  const edit = [...hip];
  edit[4] = flank;
  const rows = editHumanTrunkSketches([hip, chest], [edit]);
  flank[0] = 99;
  assert.deepEqual(rows[0]![4], [15, 148]);
  assert.deepEqual(hip[4], [10, 145]);
  assert.equal(rows[1], chest);
});

test("unknown, repeated and nonphysical trunk sketches are refused", () => {
  for (const edits of [
    [], [chest], [hip, hip], [[...hip.slice(0, 5), [0.5, 1], hip[6]]],
    [[...hip.slice(0, 4), [100, 120], hip[5], hip[6]]],
  ]) assert.throws(() => editHumanTrunkSketches([hip], edits), RangeError);
});
