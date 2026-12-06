import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { CarrySolidBlendRailV2 } from "./CarrySolidBlendRailV2";
import { carrySolidBlendRailSeam } from "./carrySolidBlendRailSeam";
import { prepareBlendRailChart } from "./prepareBlendRailChart";

describe("carrySolidBlendRailSeam", () => {
  const turn: number = 2 * Math.PI;
  // A rail at station 5 whose phase advances one turn with the clock.
  const rail = prepareBlendRailChart(
    Array.from({ length: 8 }, (_, k): CarrySolidBlendRailV2 => [5, (turn * k) / 8]),
    turn,
  );
  const seam = carrySolidBlendRailSeam(rail, turn, 7, 8);
  const close = (actual: readonly number[], expected: readonly number[]): void =>
    actual.forEach((x: number, k: number): void => assert.ok(Math.abs(x - expected[k]!) < 1e-12, `${k}: ${x} vs ${expected[k]}`));

  test("maps a band point to the rail's chart point at its clock", () => {
    assert.equal(seam.band.count, 8);
    close(seam.band.across(0, 1.5), [5, 1.5]);
  });

  test("maps an owner point to the owner's station at the clock of its foot on the columns", () => {
    assert.equal(seam.owner.count, 8);
    close(seam.owner.across(5, 1), [7, 1]);
    // A point off the rail in station keeps its foot's clock.
    close(seam.owner.across(6, 1), [7, 1]);
  });

  test("reads the closing segment's clocks through the period", () => {
    close(seam.owner.across(5, 6), [7, 6]);
  });
});
