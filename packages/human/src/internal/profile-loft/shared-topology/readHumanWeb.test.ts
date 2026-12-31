import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { measureHumanFingerGap } from "../measureHumanFingerGap";
import { readDigitSection } from "./readDigitSection";
import { readHumanWeb } from "./readHumanWeb";
import { resolveHumanJoinWidths } from "./resolveHumanJoinWidths";

function shaft(x: number, y: number, half: number): IHumanSkinSketch {
  return {
    places: [1.25, 1.65], half, detail: 0.2,
    rows: [y - 2, y + 2].map((at): AutoMovieVector3Tuple[] => [
      [x - half, at, 0], [x, at, -2], [x + half, at, 0], [x, at, 2],
    ]),
  };
}

test("the finger and toe seed lies between the facing walls despite unequal lengths and widths", () => {
  const a = shaft(9, 0, 4);
  const b = shaft(17, 23, 3);
  for (const right of [false, true]) {
    const web = readHumanWeb(readDigitSection(a, right), readDigitSection(b, right));
    assert.ok(web);
    assert.equal(web.gap, 1);
    assert.equal(web.point[0], right ? -13.5 : 13.5);
    assert.ok(Math.abs(web.point[1] - 11.5) < 1e-12);
    assert.equal(web.point[2], 0);
  }
  assert.equal(measureHumanFingerGap([a, b]), 1);
  const hand = { index: a, middle: b, ring: shaft(26, 15, 3), pinky: shaft(36, 13, 3),
    "middle.right": shaft(16, 22, 3) };
  const left = resolveHumanJoinWidths(hand);
  assert.equal(left.fingers, 1);
  assert.equal(resolveHumanJoinWidths(hand, "right").fingers, 0);
  assert.throws(() => left.neck, /Missing part: head/u);
  assert.equal(left.fingers, 1);
});
