import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanMound } from "./IHumanMound";
import { raiseHumanBust } from "./raiseHumanBust";

const RIBS = 100;
const mound = (direction: number): IHumanMound => ({ place: 2, direction, height: 30, half: 50, fold: 0.6, upper: 1 });
const raised = (direction: number, turn: number): number => raiseHumanBust(RIBS, mound(direction), turn, 0) - RIBS;

// Bases of half 50 degrees that also reach that far inwards would both cross the median and raise a crest between the points.
test("the skin over the breastbone lies on the ribs between two breasts", (): void => {
  for (const turn of [82, 86, 90, 94, 98]) assert.equal(raised(52, turn), 0, `${turn} degrees`);
  assert.ok(raised(52, 80) > 0 && raised(52, 100) > 0);
});

test("a breast keeps its foremost point and its whole base to the side", (): void => {
  for (const turn of [52, 128]) assert.equal(raised(52, turn), 30);
  assert.ok(raised(52, 4) > 0);
  assert.equal(raised(52, 1), 0);
});

test("breasts whose points stand close together meet over the bone without a ridge", (): void => {
  const median = raised(75, 90);
  assert.ok(median > 0 && median < 30, `${median}`);
  for (let turn = 75; turn < 90; ++turn) assert.ok(raised(75, turn + 1) <= raised(75, turn), `${turn} degrees`);
});
