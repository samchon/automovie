import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanMound } from "./IHumanMound";
import { raiseHumanBust } from "./raiseHumanBust";

const RIBS = 100;
const mound = (direction: number): IHumanMound => ({ place: 2, direction, height: 30, half: 50, fold: 0.6, upper: 1 });
const raised = (direction: number, turn: number): number => raiseHumanBust(RIBS, mound(direction), turn, 0) - RIBS;

// Bases of half 50 degrees that also reach that far inwards would both cross the median and raise a crest between the points.
test("two breasts run out on the middle of the breastbone without a crest between them", (): void => {
  assert.equal(raised(52, 90), 0);
  for (let turn = 52; turn < 90; ++turn) assert.ok(raised(52, turn + 1) < raised(52, turn), `${turn} degrees`);
  for (const off of [2, 6, 20]) assert.ok(Math.abs(raised(52, 90 - off) - raised(52, 90 + off)) < 1e-12);
});

// A base that ended at the edge of the bone, 30 degrees from this point, turned by 0.39 of slope there and drew an upright edge.
test("the skin leaves the chest wall towards the median evenly over the half breastbone", (): void => {
  const fall = (turn: number): number => (raised(52, turn) - raised(52, turn + 4)) / (4 * Math.PI / 180 * RIBS);
  const turns: number[] = Array.from({ length: 9 }, (_, i) => fall(50 + 4 * i) - fall(54 + 4 * i));
  assert.ok(Math.max(...turns) < 0.3, turns.map((turn) => turn.toFixed(3)).join(" "));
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
