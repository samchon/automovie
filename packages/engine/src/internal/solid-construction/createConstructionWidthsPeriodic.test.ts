import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createConstructionWidthsPeriodic } from "./createConstructionWidthsPeriodic";

describe("createConstructionWidthsPeriodic", () => {
  const near = (actual: number, expected: number): void =>
    assert.ok(Math.abs(actual - expected) <= 64 * Number.EPSILON * Math.max(1, Math.abs(expected)), `${actual} vs ${expected}`);

  test("passes through each value at its uniform phase from the start", () => {
    const values: number[] = [3, 5, 4, 7, 6];
    const law = createConstructionWidthsPeriodic(values, 1);
    values.forEach((v: number, m: number): void => near(law(1 + (2 * Math.PI * m) / values.length), v));
  });

  test("repeats every turn", () => {
    const law = createConstructionWidthsPeriodic([2, 9, 4, 1], -0.5);
    near(law(0.3 + 2 * Math.PI), law(0.3));
  });

  test("keeps constant values constant", () => {
    const law = createConstructionWidthsPeriodic([2.5, 2.5, 2.5, 2.5, 2.5, 2.5], 0);
    for (const t of [0, 0.4, 2, 5.9]) near(law(t), 2.5);
  });
});
