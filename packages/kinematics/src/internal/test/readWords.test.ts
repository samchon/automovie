import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readWords } from "./readWords";

const { cos, exp, sin } = AutoMovieGeometryMath;

test("an exponential reads the words of its argument once, and a sine or cosine up to an eighth turn twice", (): void => {
  for (const power of [-700, -2, -0.5, 0, 0.25, 3])
    assert.deepEqual(readWords(() => exp(power)), { value: exp(power), words: [power] });
  for (const angle of [0.001, 0.3, Math.PI / 4])
    for (const wave of [cos, sin])
      assert.deepEqual(readWords(() => wave(angle)), { value: wave(angle), words: [angle, angle] });
  // Beyond an eighth turn the angle is reduced first, and what it leaves is read too.
  for (const wave of [cos, sin]) {
    const { words } = readWords(() => wave(2));
    assert.equal(words[0], 2);
    assert.ok(words.length >= 3);
  }
  assert.deepEqual(readWords(() => Math.sqrt(2)).words, []);
});

test("the host stands as before behind an act that throws", (): void => {
  const before = Object.getOwnPropertyDescriptor(DataView.prototype, "setFloat64");
  assert.throws(() => readWords(() => {
    throw new Error("the act failed");
  }), /the act failed/u);
  assert.deepEqual(Object.getOwnPropertyDescriptor(DataView.prototype, "setFloat64"), before);
});
