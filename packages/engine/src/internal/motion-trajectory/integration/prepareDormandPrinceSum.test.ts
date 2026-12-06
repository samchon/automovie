import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDormandPrinceSum } from "./prepareDormandPrinceSum";

describe("prepareDormandPrinceSum", (): void => {
  test("is h times the weighted stage sum when the total is the weight sum", (): void => {
    // h (3 u0 + 1 (u1 - u0) + 2 (u2 - u0)) = h (u1 + 2 u2).
    const sum = prepareDormandPrinceSum([0, 1, 2], 3);
    assert.deepEqual(
      sum(
        [
          { x: 1, y: 1, z: 1 },
          { x: 2, y: 0, z: 0 },
          { x: 0, y: 4, z: 0 },
        ],
        0.5,
      ),
      { x: 1, y: 4, z: 0 },
    );
  });

  test("integrates a constant rate exactly whatever the weights", (): void => {
    const c: IAutoMovieVector3 = { x: 0.1, y: -3, z: 7 };
    const sum = prepareDormandPrinceSum([0.25, -1.5, 3.25], 2);
    assert.deepEqual(sum([c, c, c], 0.5), { x: 0.5 * (2 * 0.1), y: 0.5 * (2 * -3), z: 0.5 * (2 * 7) });
  });

  test("skips a stage with zero weight, even one not evaluated", (): void => {
    const sum = prepareDormandPrinceSum([0, 0, 1], 1);
    assert.deepEqual(sum([{ x: 1, y: 2, z: 3 }, undefined, { x: 4, y: 6, z: 8 }], 2), { x: 8, y: 12, z: 16 });
  });

  test("has no sum without the first stage", (): void => {
    assert.equal(prepareDormandPrinceSum([1], 1)([undefined], 1), undefined);
  });
});
