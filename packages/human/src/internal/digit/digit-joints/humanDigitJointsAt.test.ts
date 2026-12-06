import { AutoMovieEngineHandAnthropometry } from "@automovie/engine";
import type { IAutoMovieHandAnthropometry } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanDigitJointsAt } from "./humanDigitJointsAt";

const TOLERANCE: number = 1e-12;

describe("humanDigitJointsAt", () => {
  test("reads the sex's row with one-based digit and joint numbers at the reference hand length", () => {
    const [female, male]: readonly [number, number] = AutoMovieEngineHandAnthropometry.HAND_LENGTH;
    near(humanDigitJointsAt("female", female, 1, 1), row(0, 0, 0));
    near(humanDigitJointsAt("male", male, 5, 2), row(1, 4, 1));
  });

  test("scales breadth and girth in proportion to hand length", () => {
    const base: IAutoMovieHandAnthropometry.IJoint = humanDigitJointsAt("male", 190, 3, 2);
    const longer: IAutoMovieHandAnthropometry.IJoint = humanDigitJointsAt("male", 285, 3, 2);
    assert.ok(Math.abs(longer.breadth - 1.5 * base.breadth) <= TOLERANCE);
    assert.ok(Math.abs(longer.girth - 1.5 * base.girth) <= TOLERANCE);
  });
});

/** The anthropometry table's entry by zero-based sex, digit and joint. */
function row(sex: 0 | 1, digit: number, joint: 0 | 1): IAutoMovieHandAnthropometry.IJoint {
  const read: IAutoMovieHandAnthropometry.IJoint | undefined =
    AutoMovieEngineHandAnthropometry.JOINTS[sex][digit]?.[joint];
  assert.ok(read !== undefined);
  return read;
}

function near(actual: IAutoMovieHandAnthropometry.IJoint, expected: IAutoMovieHandAnthropometry.IJoint): void {
  assert.ok(Math.abs(actual.breadth - expected.breadth) <= TOLERANCE, `${actual.breadth} vs ${expected.breadth}`);
  assert.ok(Math.abs(actual.girth - expected.girth) <= TOLERANCE, `${actual.girth} vs ${expected.girth}`);
}
