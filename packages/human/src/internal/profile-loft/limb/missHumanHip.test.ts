import assert from "node:assert/strict";
import { test } from "vitest";

import { missHumanHip } from "./missHumanHip";

function told(hipBreadth: number, buttockDepth: number): [string, number, number][] {
  const misses: [string, number, number][] = [];
  missHumanHip({ hipBreadth, buttockDepth }, [800, 300, 200], (measure, asked, drawn) => misses.push([measure, asked, drawn]));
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
