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

test("all four margins run out C1-smoothly while the lower pole stays fuller than the sides and upper pole", (): void => {
  const slopeUp = (up: number, step: number): number => moundHumanBreast(BASE, 0, up + step) / Math.abs(step);
  const slopeSide = (across: number, step: number): number => moundHumanBreast(BASE, across + step, 0) / Math.abs(step);
  // C1 smoothness: boundary slope vanishes as step -> 0 at all four poles.
  assert.ok(slopeUp(-64, 1e-4) < slopeUp(-64, 0.01) / 3);
  assert.ok(slopeUp(-64, 0.01) < 0.005);
  assert.ok(slopeUp(100, -0.01) < 0.001);
  assert.ok(slopeSide(66, -0.01) < 0.001);
  assert.ok(slopeSide(-66, 0.01) < 0.001);
  // Teardrop asymmetry: at 90% radius, lower pole > lateral > upper pole.
  const lower = moundHumanBreast(BASE, 0, -0.9 * BASE.fold);
  const lateral = moundHumanBreast(BASE, 0.9 * BASE.half, 0);
  const upper = moundHumanBreast(BASE, 0, 0.9 * BASE.upper);
  assert.ok(lower > lateral && lateral > upper && upper > 0, `${lower}, ${lateral}, ${upper}`);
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
