import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { turnThroughGap } from "./turnThroughGap";

const BODY = { shoulderHalfWidth: 0.2, upperArmRadius: 0.05, chestBreadth: 0.32, chestDepth: 0.24 };

test("a body faces its way through a wide gap and turns by the least angle through a narrow one", () => {
  // Half a metre across, it needs 1.3 times that to go straight ahead.
  assert.equal(turnThroughGap(0.651, BODY).turn, 0);
  // It may fill 0.3 m. The arms do so at a turn of 60 degrees, where the chest is narrower.
  const { turn, across } = turnThroughGap(1.3 * 0.3, BODY);
  assert.ok(nclose(turn, 60, 1e-9) && nclose(across, 0.15, 1e-9));
  let last: number = 0;
  for (const width of [0.7, 0.6, 0.5, 0.4, 0.33, 0.2]) {
    const least: number = turnThroughGap(width, BODY).turn;
    assert.ok(least >= last);
    last = least;
  }
});

test("a gap that a body fills even side on is passed side on", () => {
  for (const width of [0.3, 0.1]) {
    const { turn, across, along } = turnThroughGap(width, BODY);
    assert.ok(nclose(turn, 90, 1e-9) && nclose(across, 0.12, 1e-9) && nclose(along, 0.25, 1e-9));
  }
});
