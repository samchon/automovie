import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundoffQuadrupedAttachments } from "./roundoffQuadrupedAttachments";

describe("roundoffQuadrupedAttachments", (): void => {
  test("is 64 machine epsilons at unit scale and below", (): void => {
    const zero = { x: 0, y: 0, z: 0 };
    assert.equal(roundoffQuadrupedAttachments(zero, zero, 0.5), 64 * Number.EPSILON);
  });

  test("scales with the largest magnitude among the length and every coordinate", (): void => {
    assert.equal(
      roundoffQuadrupedAttachments({ x: 0, y: -12, z: 0 }, { x: 3, y: 0, z: 0 }, 2),
      64 * Number.EPSILON * 12,
    );
    assert.equal(
      roundoffQuadrupedAttachments({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 2 }, -40),
      64 * Number.EPSILON * 40,
    );
  });
});
