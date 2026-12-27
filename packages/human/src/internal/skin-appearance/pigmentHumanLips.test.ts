import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_LIP_GROUPS } from "./HUMAN_LIP_GROUPS";
import { HUMAN_LIP_MEASURES } from "./HUMAN_LIP_MEASURES";
import type { IHumanPigmentFit } from "./IHumanPigmentFit";
import { fitHumanLipGroups } from "./fitHumanLipGroups";
import { fitHumanPigment } from "./fitHumanPigment";
import { humanSkinReflectance } from "./humanSkinReflectance";
import { measureHumanSkinLab } from "./measureHumanSkinLab";
import { pigmentHumanLips } from "./pigmentHumanLips";

test("a neutral reflectance has no hue and white has the lightness 100", (): void => {
  const white: number[] = measureHumanSkinLab([1, 1, 1]);
  [100, 0, 0].forEach((value: number, k: number): void => assert.ok(nclose(white[k]!, value, 0.02)));
  // 18 percent of white reads as the middle grey of CIELAB, 49.5.
  assert.ok(nclose(measureHumanSkinLab([0.18, 0.18, 0.18])[0], 49.5, 0.05));
  assert.ok(nclose(measureHumanSkinLab([0, 0, 0])[0], 0, 1e-9));
});

test("the pigments of a colour that they made are found again", (): void => {
  for (const [melanin, haemoglobin] of [[0.03, 0.01], [0.2, 0.15]] as const) {
    const fit: IHumanPigmentFit =
      fitHumanPigment(measureHumanSkinLab(humanSkinReflectance(melanin, 0.7, haemoglobin).rgb), 0.7, 0);
    assert.ok(fit.residual < 0.05, `${fit.residual}`);
    assert.ok(nclose(fit.melanin / melanin, 1, 0.02) && nclose(fit.haemoglobin / haemoglobin, 1, 0.02));
  }
});

test("the stored pigments of the measured lips are those that the reflectance gives", (): void => {
  assert.deepEqual(HUMAN_LIP_GROUPS, fitHumanLipGroups());
});

test("lips are redder than the skin of every person and darken with its melanin", (): void => {
  let last: number = Infinity;
  const read: ReturnType<typeof pigmentHumanLips> = pigmentHumanLips(0.7);
  for (const melanin of [0, 0.024, 0.1, 0.4]) {
    const lips: ReturnType<typeof read> = read({ melanin, haemoglobin: 0.02 });
    assert.equal(lips.residuals.length, HUMAN_LIP_MEASURES.length);
    // Two pigments do not reach a measured lip exactly. The farthest one stays 5.9 away, the lightest group.
    lips.residuals.forEach((residual: number): void => assert.ok(residual < 6, `${lips.residuals.join()}`));
    if (melanin === 0) assert.equal(lips.melanin, 0);
    const lip: number[] = measureHumanSkinLab(humanSkinReflectance(lips.melanin, 0.7, lips.haemoglobin).rgb);
    const skin: number[] = measureHumanSkinLab(humanSkinReflectance(melanin, 0.7, 0.02).rgb);
    assert.ok(lip[0]! < skin[0]! && lips.haemoglobin > 0.02);
    assert.ok(lip[0]! < last);
    last = lip[0]!;
  }
});
