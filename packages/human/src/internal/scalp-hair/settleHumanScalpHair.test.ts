import type { IAutoMovieHumanScalpHair } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { settleHumanScalpHair } from "./settleHumanScalpHair";

const BOB: IAutoMovieHumanScalpHair = { style: "bob", length: 200, curl: "I", hairline: "round", color: "black" };

function paths(hair: IAutoMovieHumanScalpHair): readonly string[] {
  return settleHumanScalpHair(hair).findings.map(({ path }): string => path);
}

test("hair inside its ranges is the authored record itself", (): void => {
  for (const hair of [
    { ...BOB, density: 10, lift: 0, recession: -20 },
    { ...BOB, density: 400, lift: 40, recession: 60 },
    { ...BOB, length: 0, hairline: "triangular" as const },
  ]) {
    const settled: ReturnType<typeof settleHumanScalpHair> = settleHumanScalpHair(hair);
    assert.equal(settled.hair, hair);
    assert.deepEqual(settled.findings, []);
  }
});

test("hair outside its ranges grows at the nearest value, and each change is named", (): void => {
  const input: IAutoMovieHumanScalpHair = {
    ...BOB, length: 1600, density: NaN, lift: 41, recession: 61,
  };
  assert.deepEqual(settleHumanScalpHair(input).hair, {
    ...BOB, length: 1500, density: 10, lift: 40, recession: 60,
  });
  assert.deepEqual(paths(input), ["hair.length", "hair.density", "hair.lift", "hair.recession"]);
});

test("every cut takes every hairline, length and height", (): void => {
  for (const style of ["crop", "short", "bob"] as const)
    for (const length of [5, 50, 300, 700])
      for (const hairline of ["round", "mShaped", "rectangular", "bellShaped", "triangular"] as const)
        assert.deepEqual(paths({ ...BOB, style, length, hairline, lift: 20 }), []);
});
