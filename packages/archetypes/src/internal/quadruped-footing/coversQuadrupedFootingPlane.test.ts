import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { coversQuadrupedFootingPlane } from "./coversQuadrupedFootingPlane";

const PATCH = { x: [0, 2] as const, z: [-1, 1] as const };

describe("coversQuadrupedFootingPlane", (): void => {
  test("covers a point inside the patch", (): void => {
    assert.equal(coversQuadrupedFootingPlane(PATCH, { x: 1, z: 0 }), true);
  });

  test("closes each bound below and opens it above", (): void => {
    assert.equal(coversQuadrupedFootingPlane(PATCH, { x: 0, z: -1 }), true);
    assert.equal(coversQuadrupedFootingPlane(PATCH, { x: 2, z: 0 }), false);
    assert.equal(coversQuadrupedFootingPlane(PATCH, { x: 1, z: 1 }), false);
  });

  test("misses a point beside the patch on either axis", (): void => {
    assert.equal(coversQuadrupedFootingPlane(PATCH, { x: -0.5, z: 0 }), false);
    assert.equal(coversQuadrupedFootingPlane(PATCH, { x: 1, z: -1.5 }), false);
  });
});
