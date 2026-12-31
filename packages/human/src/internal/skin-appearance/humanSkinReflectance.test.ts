import { AutoMovieGeometryMath } from "@automovie/geometry";
import { fitHumanPigment } from "./fitHumanPigment";
import { measureHumanSkinLab } from "./measureHumanSkinLab";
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

test("Remove repeated spectral solves from clipped skin pigment grids", (): void => {
  const log = AutoMovieGeometryMath.log(320);
  for (const count of [16, 32]) {
    for (let index = 0; index < count; ++index) {
      const share = index / count;
      const lab: [number, number, number] = index % 3 === 0 ? [140, 0, 0]
        : index % 3 === 1 ? [-20, 0, 0]
        : measureHumanSkinLab(humanSkinReflectance(0.1, share, 0.01).rgb);
      let solves = 0;
      const measured = new Proxy(lab, {
        get(values, key) {
          if (key === "0") ++solves;
          return Reflect.get(values, key);
        },
      });
      const answer = fitHumanPigment(measured, share, 0);
      let best = { melanin: 0, haemoglobin: 0.001, residual: Infinity };
      let u = 0.5;
      let v = 0.5;
      let limit = 0;
      for (let reach = 0.5; ; reach /= 2) {
        const x = u;
        const y = v;
        let worst = 0;
        const pairs = new Set<string>();
        for (let i = -3; i <= 3; ++i)
          for (let j = -3; j <= 3; ++j) {
            const a = Math.max(0, Math.min(1, x + reach * i / 3));
            const b = Math.max(0, Math.min(1, y + reach * j / 3));
            pairs.add(a + "/" + b);
            const melanin = 0.5 * a * a;
            const haemoglobin = 0.001 * AutoMovieGeometryMath.exp(b * log);
            const sample = measureHumanSkinLab(humanSkinReflectance(melanin, share, haemoglobin).rgb);
            const residual = AutoMovieGeometryMath.hypot(sample[0] - lab[0], sample[1] - lab[1], sample[2] - lab[2]);
            worst = Math.max(worst, residual);
            if (residual < best.residual) {
              best = { melanin, haemoglobin, residual };
              u = a;
              v = b;
            }
          }
        const fresh = pairs.size - Number(reach !== 0.5);
        if (reach < 0.5 && (x === 0 || x === 1) && (y === 0 || y === 1)) assert.ok(fresh <= 15);
        limit += fresh;
        if (worst - best.residual <= 0.02) break;
        assert.ok(reach > Number.EPSILON);
      }
      assert.deepEqual(answer, best);
      assert.equal(solves, limit);
      if (lab[0] > 100) assert.ok(answer.residual > 0);
    }
  }
});
