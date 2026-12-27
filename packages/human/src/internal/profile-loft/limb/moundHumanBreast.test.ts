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

test("the fold is an edge while the upper, medial and lateral margins run out flat (C1)", (): void => {
  const slopeUp = (up: number, step: number): number => moundHumanBreast(BASE, 0, up + step) / Math.abs(step);
  const slopeSide = (across: number, step: number): number => moundHumanBreast(BASE, across + step, 0) / Math.abs(step);
  assert.ok(slopeUp(-64, 0.01) > 0.03);
  assert.ok(slopeUp(100, -0.01) < 0.001);
  assert.ok(slopeSide(66, -0.01) < 0.001);
  assert.ok(slopeSide(-66, 0.01) < 0.001);
});

test("the upper pole is hollow from its middle on and wanes without a border", (): void => {
  const shares: number[] = Array.from({ length: 11 }, (_, i) => moundHumanBreast(BASE, 0, 10 * i));
  const falls: number[] = shares.slice(1).map((share, i) => shares[i]! - share);
  assert.ok(falls.slice(6).every((fall, i) => fall < falls[i + 5]!), falls.join(" "));
  // The last tenth holds less than a fiftieth of the projection. With the exponent of the sides it would hold nine hundredths, a border.
  assert.ok(falls[9]! < 0.02, `${falls[9]}`);
});

test("the two halves meet without a step", (): void => {
  for (const across of [0, 30, 60])
    assert.ok(Math.abs(moundHumanBreast(BASE, across, 1e-6) - moundHumanBreast(BASE, across, -1e-6)) < 1e-6);
});
