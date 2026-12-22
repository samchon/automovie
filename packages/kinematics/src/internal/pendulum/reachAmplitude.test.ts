import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAmplitude } from "./prepareAmplitude";
import { reachAmplitude } from "./reachAmplitude";
import { readAmplitude } from "./readAmplitude";

test("the amplitude is the inverse of the elliptic integral of the first kind", () => {
  // A complementary modulus of one leaves a circle, whose amplitude is its argument.
  assert.equal(readAmplitude(prepareAmplitude(1), 0.7), 0.7);
  // The worked examples of NIST DLMF 22.20(ii) and 22.20(iv), to the ten digits it prints.
  assert.ok(nclose(readAmplitude(prepareAmplitude(Math.sqrt(1 - 0.65 ** 2)), 0.8), 0.768509217, 1e-10));
  const even = prepareAmplitude(Math.SQRT1_2);
  assert.ok(nclose(reachAmplitude(even, Math.PI / 2), 1.8540746773, 1e-10));
  assert.ok(nclose(reachAmplitude(even, -Math.PI / 2), -1.8540746773, 1e-10));
  assert.equal(reachAmplitude(even, 0), 0);
  for (const complement of [0.01, 0.3, 0.9]) {
    const amplitude = prepareAmplitude(complement);
    for (const angle of [0.1, 1, 1.5, 4])
      assert.ok(nclose(readAmplitude(amplitude, reachAmplitude(amplitude, angle)), angle, 1e-10));
  }
});
