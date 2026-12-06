import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSweptCapsuleCollision } from "@automovie/interface";

import { admissible } from "./admissible";

const span = (
  radius: number,
  basis: IAutoMovieSweptCapsuleCollision.ISpan["basis"],
): IAutoMovieSweptCapsuleCollision.ISpan => {
  const o = { x: 0, y: 0, z: 0 };
  return { a0: o, a1: o, b0: o, b1: o, radius, basis };
};

describe("admissible", (): void => {
  test("admits a positive radius on a displayed or proxy basis", (): void => {
    assert.equal(admissible(span(0.1, "displayed")), true);
    assert.equal(admissible(span(0.1, "proxy")), true);
  });

  test("refuses a zero or negative radius", (): void => {
    assert.equal(admissible(span(0, "displayed")), false);
    assert.equal(admissible(span(-1, "proxy")), false);
  });
});
