import type { IAutoMovieHumanPigmentation, IAutoMovieHumanSkinAppearance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { settleHumanSkinFinish } from "./settleHumanSkinFinish";

const PIGMENT: IAutoMovieHumanPigmentation = { melanin: 0.1, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" };

test("a skin within its ranges is drawn as it is", (): void => {
  const finish: IAutoMovieHumanSkinAppearance = {
    oiliness: 1, wrinkles: 0, seed: 7,
    freckles: { density: 40, diameterMm: 2, contrast: 0 },
    marks: { melasma: { amount: 1, sites: { nose: 0.5 } } },
  };
  const settled: ReturnType<typeof settleHumanSkinFinish> = settleHumanSkinFinish(PIGMENT, finish);
  assert.deepEqual(settled, { pigmentation: PIGMENT, finish, findings: [] });
  assert.deepEqual(settleHumanSkinFinish(undefined, undefined), {
    pigmentation: undefined, finish: undefined, findings: [],
  });
});

test("a value outside takes the nearest one inside and is named by its path", (): void => {
  const { pigmentation, finish, findings }: ReturnType<typeof settleHumanSkinFinish> = settleHumanSkinFinish(
    { ...PIGMENT, melanin: 2, haemoglobin: NaN, iris: "red" as IAutoMovieHumanPigmentation["iris"] },
    {
      oiliness: -1, wrinkles: 0, seed: -1,
      moles: { count: 900, diameterMm: 3, contrast: 1 },
      marks: { melasma: { amount: 3, sites: { nose: 2 } } },
    },
  );
  assert.deepEqual(pigmentation, { ...PIGMENT, melanin: 0.5, haemoglobin: 0.001, iris: "brown" });
  assert.deepEqual(finish, {
    oiliness: 0, wrinkles: 0, seed: 0xffffffff,
    moles: { count: 200, diameterMm: 3, contrast: 1 },
    marks: { melasma: { amount: 1, sites: { nose: 1 } } },
  });
  assert.deepEqual(findings.map(({ path }): string => path).sort(), [
    "pigmentation.haemoglobin", "pigmentation.iris", "pigmentation.melanin", "skin.marks.melasma.amount",
    "skin.marks.melasma.sites.nose", "skin.moles.count", "skin.oiliness", "skin.seed",
  ]);
});
