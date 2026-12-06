import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { inTriangle } from "./inTriangle";

const A = { x: 0, y: 0 };
const B = { x: 1, y: 0 };
const C = { x: 0, y: 1 };

void test("holds interior and rim points of a counterclockwise triangle", (): void => {
  assert.equal(inTriangle({ x: 0.2, y: 0.2 }, A, B, C), true);
  assert.equal(inTriangle({ x: 0.5, y: 0 }, A, B, C), true);
  assert.equal(inTriangle(A, A, B, C), true);
  assert.equal(inTriangle({ x: 1, y: 1 }, A, B, C), false);
});

void test("holds nothing strictly inside a clockwise triangle", (): void => {
  assert.equal(inTriangle({ x: 0.2, y: 0.2 }, A, C, B), false);
});
