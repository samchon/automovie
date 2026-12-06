import type { IAutoMovieViewConic } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import type { Direction } from "../Direction";
import { direction } from "./direction";

describe("direction", () => {
  test("reads a ray's world point out of its quarter and its unit frame", () => {
    const at: Direction = direction({
      point: [0, 5],
      quarter: 1,
    } as unknown as IAutoMovieViewConic.IRay);
    assert.deepEqual(at.p, [-5, 0]);
    assert.deepEqual(at.radial, [-1, 0]);
    assert.equal(at.turn[0], -0);
    assert.equal(at.turn[1], -1);
  });

  test("refuses a ray at the origin", () => {
    assert.throws(
      () => direction({ point: [0, 0], quarter: 2 } as unknown as IAutoMovieViewConic.IRay),
      /no positive norm/,
    );
  });
});
