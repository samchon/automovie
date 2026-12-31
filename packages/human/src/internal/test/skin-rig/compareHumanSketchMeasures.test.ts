import assert from "node:assert/strict";
import { test } from "vitest";

import { failHumanSurveyCut } from "./failHumanSurveyCut";
import { compareHumanSketchMeasures } from "./compareHumanSketchMeasures";

test.each([false, true])("one failed cut keeps the other diagonal's signed misses, flip=%s", (failed): void => {
  const findings = compareHumanSketchMeasures({ chestDepth: 200, stature: 1600, neckCircumference: 300 }, [], (flip) => {
    if (flip === failed) throw new Error("unreachable tape");
    return { chestDepth: 197, stature: 1609 };
  });
  assert.deepEqual(findings, [
    `flip=${failed}: unreachable tape`,
    failed ? "chestDepth -3 / failed cut mm" : "chestDepth failed cut / -3 mm",
    failed ? "stature 9 / failed cut mm" : "stature failed cut / 9 mm",
    failed ? "neckCircumference missing / failed cut mm" : "neckCircumference failed cut / missing mm",
  ]);
});

test("two missing chest levels still compare independent sizes on both diagonals", (): void => {
  const errors = compareHumanSketchMeasures({ chestDepth: 200, stature: 1600 }, [], (flip) => {
    throw failHumanSurveyCut(new Error("no level"), { stature: flip ? 1609 : 1590 });
  });
  assert.deepEqual(errors, [
    "flip=false: no level", "flip=true: no level", "chestDepth missing / missing mm", "stature -10 / 9 mm",
  ]);
});

test("each failed diagonal names its own cut", (): void => {
  assert.deepEqual(compareHumanSketchMeasures({ chestDepth: 200 }, [], (flip) => {
    throw new Error(flip ? "front" : "side");
  }), ["flip=false: side", "flip=true: front"]);
});

test("a survey checks each local size and requires two reasons for an invisible landmark", (): void => {
  const sizes = { chestDepth: 200, stature: 1600, waistHeight: 900 };
  assert.deepEqual(compareHumanSketchMeasures(sizes, [], (flip) => ({
    chestDepth: flip ? 198 : 202, stature: flip ? 1608 : 1592, waistHeight: "no mark",
  })), ["chestDepth 2 / -2 mm"]);
  assert.deepEqual(compareHumanSketchMeasures(sizes, [], (flip) => ({
    chestDepth: flip ? 199 : 201, stature: flip ? 1608 : 1592, waistHeight: "no mark",
  })), []);
  assert.deepEqual(compareHumanSketchMeasures(sizes, [], (flip) => ({ ...sizes, waistHeight: flip ? "no mark" : 900 })),
    ["waistHeight 0 / no mark mm"]);
});
