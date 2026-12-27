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
    {
      ...BOB, color: { eumelanin: 1, pheomelanin: 0, white: 0.05 }, curl: { diameterMm: 8, pitchMm: 6 },
      hairline: [{ bearing: 0, elevation: 40 }, { bearing: 180, elevation: -35 }], fibreUm: 90,
    },
  ]) {
    const settled: ReturnType<typeof settleHumanScalpHair> = settleHumanScalpHair(hair);
    assert.equal(settled.hair, hair);
    assert.deepEqual(settled.findings, []);
  }
});

test("hair outside its ranges grows at the nearest value, and each change is named", (): void => {
  const input: IAutoMovieHumanScalpHair = {
    ...BOB, length: 1600, density: 9, lift: 41, recession: 61,
  };
  assert.deepEqual(settleHumanScalpHair(input).hair, {
    ...BOB, length: 1500, density: 10, lift: 40, recession: 60,
  });
  assert.deepEqual(paths(input), ["hair.length", "hair.density", "hair.lift", "hair.recession"]);
});

test("an own coil, line and colour are settled number by number", (): void => {
  const input: IAutoMovieHumanScalpHair = {
    ...BOB, color: { eumelanin: -1, pheomelanin: 0, white: 0 }, curl: { diameterMm: 0, pitchMm: 6 }, fibreUm: 10,
    hairline: [{ bearing: 0, elevation: 95 }, { bearing: 180, elevation: 0 }, { bearing: -180, elevation: 5 }],
  };
  assert.deepEqual(settleHumanScalpHair(input).hair, {
    ...input, color: { eumelanin: 0, pheomelanin: 0, white: 0 }, curl: { diameterMm: 1, pitchMm: 6 }, fibreUm: 20,
    hairline: [{ bearing: 0, elevation: 90 }, { bearing: 180, elevation: 0 }],
  });
  assert.deepEqual(paths(input), [
    "hair.fibreUm", "hair.color.eumelanin", "hair.curl.diameterMm", "hair.hairline[0].elevation", "hair.hairline[2]",
  ]);
  assert.equal(settleHumanScalpHair({ ...BOB, hairline: [] }).hair.hairline, "round");
});

test("every cut takes every hairline, length and height", (): void => {
  for (const style of ["crop", "short", "bob"] as const)
    for (const length of [5, 50, 300, 700])
      for (const hairline of ["round", "mShaped", "rectangular", "bellShaped", "triangular"] as const)
      {
        const input: IAutoMovieHumanScalpHair = { ...BOB, style, length, hairline, lift: 20 };
        const original = structuredClone(input);
        const settled = settleHumanScalpHair(input);
        assert.deepEqual(settled.findings, []);
        assert.deepEqual(settled.hair, original);
        assert.deepEqual(input, original);
      }
});
