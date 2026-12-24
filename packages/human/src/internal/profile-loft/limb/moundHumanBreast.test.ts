import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanBreastBase } from "./IHumanBreastBase";
import { moundHumanBreast } from "./moundHumanBreast";

const BASE: IHumanBreastBase = { half: 66, fold: 64, upper: 100 };

test("a breast is whole at its foremost point and gone at its edge", (): void => {
  assert.equal(moundHumanBreast(BASE, 0, 0), 1);
  for (const [across, up] of [[66, 0], [-66, 0], [0, -64], [0, 100], [60, 90]] as const)
    assert.equal(moundHumanBreast(BASE, across, up), 0);
});

test("the fold is an edge and the upper half runs out flat", (): void => {
  const slope = (up: number, step: number): number => moundHumanBreast(BASE, 0, up + step) / Math.abs(step);
  assert.ok(slope(-64, 0.01) > 0.03);
  assert.ok(slope(100, -0.01) < 0.001);
});

test("the two halves meet without a step", (): void => {
  for (const across of [0, 30, 60])
    assert.ok(Math.abs(moundHumanBreast(BASE, across, 1e-6) - moundHumanBreast(BASE, across, -1e-6)) < 1e-6);
});
