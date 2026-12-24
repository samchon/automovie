import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinReflectance } from "./IHumanSkinReflectance";
import { humanSkinReflectance } from "./humanSkinReflectance";

/** Rec. 709 luminance of linear sRGB. */
function luminance(value: IHumanSkinReflectance): number {
  return 0.2126 * value.rgb[0] + 0.7152 * value.rgb[1] + 0.0722 * value.rgb[2];
}

test("zero melanin makes the eumelanin share exactly irrelevant", (): void => {
  const reference: IHumanSkinReflectance = humanSkinReflectance(0, 0.7, 0.012);
  for (const share of [0, 0.25, 1]) assert.deepEqual(humanSkinReflectance(0, share, 0.012), reference);
  // A nonzero fraction must expose the share.
  assert.notDeepEqual(humanSkinReflectance(0.2, 0, 0.012).rgb, humanSkinReflectance(0.2, 1, 0.012).rgb);
});

test("melanin darkens every channel across endpoints and measured interior fractions", (): void => {
  // Melanin absorbs at least 20/mm in 400-700 nm, against a bloodless
  // baseline below 1/mm, so the epidermal transmission falls everywhere.
  const sweep: IHumanSkinReflectance[] = [0, 0.013, 0.063, 0.11, 0.18, 0.43, 0.5].map(
    (melanin: number): IHumanSkinReflectance => humanSkinReflectance(melanin, 0.7, 0.012),
  );
  for (let i: number = 1; i < sweep.length; ++i)
    for (let c: number = 0; c < 3; ++c)
      assert.ok(sweep[i]!.rgb[c]! < sweep[i - 1]!.rgb[c]!, `step ${i} channel ${c}`);
  // Pheomelanin absorbs less than eumelanin from 400 to 700 nm.
  for (const melanin of [0.013, 0.2, 0.5])
    assert.ok(luminance(humanSkinReflectance(melanin, 0, 0.012)) > luminance(humanSkinReflectance(melanin, 1, 0.012)));
});

test("blood darkens skin and lowers green against red at fixed melanin", (): void => {
  // Blood absorbs at every wavelength, so luminance falls over the whole
  // admitted range. Its extinction near 550 nm is tens of times that near
  // 650 nm, so green falls faster than red over the model range of Donner
  // and Jensen, up to 0.1. Under much melanin hardly any green light reaches the
  // blood. What the epidermis alone sends back stays, and the ratio need not fall.
  for (const melanin of [0, 0.11, 0.43]) {
    const sweep: IHumanSkinReflectance[] = [0.001, 0.012, 0.05, 0.1, 0.2, 0.32].map(
      (haemoglobin: number): IHumanSkinReflectance => humanSkinReflectance(melanin, 0.7, haemoglobin),
    );
    for (let i: number = 1; i < sweep.length; ++i) {
      assert.ok(luminance(sweep[i]!) < luminance(sweep[i - 1]!), `melanin ${melanin} step ${i}`);
      if (i <= 3 && melanin < 0.43)
        assert.ok(sweep[i]!.rgb[1] / sweep[i]!.rgb[0] < sweep[i - 1]!.rgb[1] / sweep[i - 1]!.rgb[0], `melanin ${melanin} ratio ${i}`);
    }
  }
});

test("every admitted corner stays inside the linear sRGB gamut", (): void => {
  for (const melanin of [0, 0.5])
    for (const share of [0, 1])
      for (const haemoglobin of [0.001, 0.32]) {
        const value: IHumanSkinReflectance = humanSkinReflectance(melanin, share, haemoglobin);
        assert.equal(value.clipped, 0);
        for (const channel of value.rgb) assert.ok(channel > 0 && channel < 1);
      }
});
