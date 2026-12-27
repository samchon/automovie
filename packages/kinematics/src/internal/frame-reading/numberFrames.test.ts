import type { IAutoMovieResolvedFrameDerived } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { numberFrames } from "./numberFrames";

test.each([32, 64])("frame numbers compare only matching transforms for %d offsets", (count) => {
  const numberOf = numberFrames();
  const base: IAutoMovieResolvedFrameDerived = {
    type: "derived", rule: { type: "mass", bodies: ["cart"] },
    moment: -1, bodies: Int32Array.of(0), statements: new Int32Array(), of: [],
  };
  let reads = 0;
  const offset = (x: number): IAutoMovieResolvedFrameDerived => ({
    type: "derived", of: [base], bodies: new Int32Array(), statements: new Int32Array(), moment: -1,
    rule: {
      type: "offset", from: { type: "mass", bodies: ["cart"] },
      by: { ...TRIAL_ORIGIN, position: { get x() { ++reads; return x; }, y: 0, z: 0 } },
    },
  });
  const frames = Array.from({ length: count }, (_, i) => offset(i));
  const numbers = frames.map(numberOf);
  assert.equal(new Set(numbers).size, count);
  assert.equal(reads, count);
  assert.deepEqual(frames.map(numberOf), numbers);
  assert.equal(reads, count);
  assert.deepEqual(frames.map((_, i) => numberOf(offset(i))), numbers);
  // A clone reads its key once, then compares its position with one original.
  assert.equal(reads, 4 * count);
  assert.equal(numberOf(offset(-0)), numbers[0]);
  assert.notEqual(numberOf(offset(1 + Number.EPSILON)), numbers[1]);
});
