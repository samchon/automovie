import assert from "node:assert/strict";
import { test } from "vitest";

import { parameter } from "./parameter";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";

const JET: IAutoMovieViewAxisJet.IJet = {
  value: { origin: [0, 4, 0], u: [1, 0, 0], v: [0, 0, 1] },
  first: { origin: [1, 0, 0], u: [0, 0, 0], v: [0, 0, 0] },
  second: { origin: [0, 1, 0], u: [0, 0, 0], v: [0, 0, 0] },
};

void test("keeps the station jet without a coordinate", (): void => {
  assert.equal(parameter(JET, undefined, 4), JET);
});

void test("carries the jet into a root coordinate by the chain rule", (): void => {
  // Station s = q^2 / 4 above a bottom pole at 0: ds/dq = 2 sqrt(s) = 4 and
  // d2s/dq2 = 2 at s = 4.
  const jet: IAutoMovieViewAxisJet.IJet | null = parameter(JET, { type: "root", pole: 0, end: "bottom" }, 4);
  assert.equal(jet!.value, JET.value);
  assert.deepEqual(jet!.first.origin, [4, 0, 0]);
  assert.deepEqual(jet!.second.origin, [2, 16, 0]);
});

void test("returns null outside the coordinate's domain", (): void => {
  assert.equal(parameter(JET, { type: "root", pole: 5, end: "bottom" }, 4), null);
});
