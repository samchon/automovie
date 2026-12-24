import type { IAutoMovieHumanPigmentation, IAutoMovieHumanSkinAppearance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { settleHumanSkinFinish } from "./settleHumanSkinFinish";

const PIGMENT: IAutoMovieHumanPigmentation = { melanin: 0.1, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" };

test("a skin within its ranges is drawn as it is", (): void => {
  const finish: IAutoMovieHumanSkinAppearance = {
    oiliness: 1, wrinkles: 0, seed: 7,
    marks: {
      melasma: { amount: 1, sites: { nose: 0.5 } },
      mole: { amount: 0, placed: [{ at: { joint: "head", toward: { x: 1, y: 0, z: 0.3 } }, sizeMm: 3 }] },
      own: [{ amount: 1, melanin: -0.1, heightMm: 5 }],
    },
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
      marks: { melasma: { amount: 3, sites: { nose: 2 } }, mole: { amount: 1, sizeMm: 900 }, own: [{ amount: 0, blood: 1 }] },
    },
  );
  assert.deepEqual(pigmentation, { ...PIGMENT, melanin: 0.5, haemoglobin: 0.001, iris: "brown" });
  assert.deepEqual(finish, {
    oiliness: 0, wrinkles: 0, seed: 0xffffffff,
    marks: { melasma: { amount: 1, sites: { nose: 1 } }, mole: { amount: 1, sizeMm: 200 }, own: [{ amount: 0, blood: 0.32 }] },
  });
  assert.deepEqual(findings.map(({ path }): string => path).sort(), [
    "pigmentation.haemoglobin", "pigmentation.iris", "pigmentation.melanin", "skin.marks.melasma.amount",
    "skin.marks.melasma.sites.nose", "skin.marks.mole.sizeMm", "skin.marks.own[0].blood", "skin.oiliness", "skin.seed",
  ]);
});
