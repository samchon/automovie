import assert from "node:assert/strict";
import { test } from "vitest";

import { placeContactBoundary } from "./placeContactBoundary";

test("a boundary stated at an event opens at the event's second", (): void => {
  const arrived: number = 1.7999999999999998;
  const end: number = 2.3;
  const back: number = (arrived / end) * end;
  assert.notEqual(back, arrived);
  assert.equal(placeContactBoundary(back, [0.5, arrived, end]), arrived);
});

test("a boundary away from every event keeps its own second", (): void => {
  assert.equal(placeContactBoundary(1.2, [1, 1.3]), 1.2);
  assert.equal(placeContactBoundary(1.00002, [1]), 1.00002);
  assert.equal(placeContactBoundary(0, []), 0);
});
