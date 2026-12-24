import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { missHumanHip } from "./missHumanHip";

/** A left tube of an elliptic section, 60 mm to the side and 100 mm to the front, whose middle lies 90 mm from the midline. */
const PART: AutoMovieVector3Tuple[][] = [0, 10, 20].map((y) =>
  Array.from({ length: 180 }, (_, i) => [90 + 60 * Math.cos(Math.PI * i / 90), y, 100 * Math.sin(Math.PI * i / 90)]));

function told(hipBreadth: number, buttockDepth: number): [string, number, number][] {
  const misses: [string, number, number][] = [];
  missHumanHip({ hipBreadth, buttockDepth }, 13, [PART], (measure, asked, drawn) => misses.push([measure, asked, Math.round(drawn)]));
  return misses;
}

test("a hip with the breadth and the depth that were asked for tells nothing", (): void => {
  assert.deepEqual(told(300, 200), []);
  assert.deepEqual(told(300.9, 199.1), []);
});

test("each of both is told by itself, whichever way it misses", (): void => {
  assert.deepEqual(told(320, 200), [["hipBreadth", 320, 300]]);
  assert.deepEqual(told(300, 180), [["buttockDepth", 180, 200]]);
  assert.deepEqual(told(280, 230), [["hipBreadth", 280, 300], ["buttockDepth", 230, 200]]);
});
