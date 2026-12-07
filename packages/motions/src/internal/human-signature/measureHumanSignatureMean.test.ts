import assert from "node:assert/strict";
import { test } from "vitest";
import { measureHumanSignatureMean } from "./measureHumanSignatureMean";

test("measureHumanSignatureMean averages a reading over the given instants", () => {
  assert.equal(measureHumanSignatureMean([0, 1, 2, 3], (t: number): number => 2 * t), 3);
  assert.equal(measureHumanSignatureMean([5], (): number => -4), -4);
});
