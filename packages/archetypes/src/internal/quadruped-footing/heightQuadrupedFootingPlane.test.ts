import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { heightQuadrupedFootingPlane } from "./heightQuadrupedFootingPlane";

describe("heightQuadrupedFootingPlane", (): void => {
  test("rises from the origin by each slope over the run along its axis", (): void => {
    const plane = { origin: { x: 2, y: 1, z: -1 }, slope: { x: 0.5, z: -0.25 } };
    assert.equal(heightQuadrupedFootingPlane(plane, 2, -1), 1);
    assert.equal(heightQuadrupedFootingPlane(plane, 4, -1), 2);
    assert.equal(heightQuadrupedFootingPlane(plane, 2, 3), 0);
    assert.equal(heightQuadrupedFootingPlane(plane, 0, 1), -0.5);
  });

  test("is level at the origin's height without slope", (): void => {
    const plane = { origin: { x: 0, y: 0.75, z: 0 }, slope: { x: 0, z: 0 } };
    assert.equal(heightQuadrupedFootingPlane(plane, -8, 13), 0.75);
  });
});
