import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAbductionRange } from "./prepareAbductionRange";
import type { IAutoMovieJointConstraint } from "@automovie/interface";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";

describe("prepareAbductionRange", (): void => {
  test("holds the abduction interval without a flexed ceiling", (): void => {
    const range = prepareAbductionRange({ flexion: null, abduction: { min: -10, max: 30 }, twist: null });
    assert.deepEqual(range(90), { min: -10, max: 30 });
  });

  test("raises the ceiling linearly with flexion up to the flexed angle", (): void => {
    const range = prepareAbductionRange({
      flexion: { min: -20, max: 120 },
      abduction: { min: -10, max: 30 },
      abductionFlexed: { flexion: 90, max: 60 },
      twist: null,
    });
    assert.deepEqual(range(45), { min: -10, max: 45 });
    assert.deepEqual(range(180), { min: -10, max: 60 });
  });

  test("keeps the rest interval at or below zero flexion and for a null flexion", (): void => {
    const range = prepareAbductionRange({
      flexion: { min: -20, max: 120 },
      abduction: { min: -10, max: 30 },
      abductionFlexed: { flexion: 90, max: 60 },
      twist: null,
    });
    assert.deepEqual(range(-15), { min: -10, max: 30 });
    assert.deepEqual(range(null), { min: -10, max: 30 });
  });

  test("keeps an immobile abduction immobile", (): void => {
    const range = prepareAbductionRange({
      flexion: null,
      abduction: null,
      abductionFlexed: { flexion: 90, max: 60 },
      twist: null,
    });
    assert.equal(range(45), null);
  });
});


test("abductionRange widens the upper abduction bound linearly with flexion", (): void => {
  /** Rounding of one interpolation. */
  const ROUNDING: number = 1e-12;

  /** Abduction -10..20, widening to 60 at 90 degrees of flexion. */
  const FLEXED: IAutoMovieJointConstraint = {
    flexion: null,
    abduction: { min: -10, max: 20 },
    abductionFlexed: { flexion: 90, max: 60 },
    twist: null,
  };

  const read = prepareAbductionRange(FLEXED);
  const half = read(45);
  assert.equal(
    half !== null && nclose(half.max, 40, ROUNDING) && half.min === -10,
    true,
    "half share",
  );
  assert.deepEqual(read(200)!.max, 60, "a clamped share");
  assert.deepEqual(
    [read(null), read(0)],
    [
      { min: -10, max: 20 },
      { min: -10, max: 20 },
    ],
    "no flexion",
  );
  assert.equal(
    prepareAbductionRange({
      ...FLEXED,
      abduction: null,
    })(45) === null &&
      prepareAbductionRange({
        ...FLEXED,
        abductionFlexed: null,
      })(45)!.max === 20,
    true,
    "no range or no rule",
  );
});
