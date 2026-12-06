import type { IAutoMovieViewConic } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepare } from "./prepare";

const E: number = Math.SQRT2 - 1;

describe("prepare", () => {
  test("prepares equal extents at the ellipse shoulder without a failure", () => {
    const geometry: IAutoMovieViewConic.ICurve = prepare({
      extents: [5, 5, 5, 5],
      shoulders: [E, E, E, E],
    });
    assert.equal(geometry.failure, null);
  });

  test("leaves its inputs unchanged", () => {
    const extents: number[] = [5, 4, 3, 2];
    const shoulders: number[] = [E, 0.5, E, 0.3];
    prepare({ extents, shoulders });
    assert.deepEqual(extents, [5, 4, 3, 2]);
    assert.deepEqual(shoulders, [E, 0.5, E, 0.3]);
  });
});
