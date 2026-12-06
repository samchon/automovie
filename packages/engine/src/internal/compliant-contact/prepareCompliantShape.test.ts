import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCompliantShape } from "./prepareCompliantShape";

const ORIGIN = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("prepareCompliantShape", (): void => {
  test("prepares only round contact without polytopes and both round and convex with polytopes", (): void => {
    const sphere: IAutoMoviePhysicalShape = {
      kind: "sphere",
      id: "ball",
      material: "rubber",
      radius: 0.5,
      transform: ORIGIN,
    };
    const box: IAutoMoviePhysicalShape = {
      kind: "box",
      id: "block",
      material: "wood",
      halfExtents: { x: 1, y: 1, z: 1 },
      transform: ORIGIN,
    };

    const roundOnly = prepareCompliantShape(sphere, false);
    assert.ok(roundOnly.round !== undefined);
    assert.equal(roundOnly.convex, undefined);
    assert.equal(roundOnly.round().radius, 0.5);

    const boxWithoutPolytope = prepareCompliantShape(box, false);
    assert.equal(boxWithoutPolytope.round, undefined);
    assert.equal(boxWithoutPolytope.convex, undefined);

    const sphereWithPolytope = prepareCompliantShape(sphere, true);
    assert.ok(sphereWithPolytope.round !== undefined);
    assert.ok(sphereWithPolytope.convex !== undefined);

    const boxWithPolytope = prepareCompliantShape(box, true);
    assert.equal(boxWithPolytope.round, undefined);
    assert.ok(boxWithPolytope.convex !== undefined);
  });

  test("defers malformed-shape preparation errors until the pair actually reads the shape", (): void => {
    const invalidSphere: IAutoMoviePhysicalShape = {
      kind: "sphere",
      id: "bad-ball",
      material: "rubber",
      radius: -1,
      transform: ORIGIN,
    };
    // Construction itself must not throw so an uninvolved collider cannot abort world preparation.
    const deferred = prepareCompliantShape(invalidSphere, true);
    assert.throws((): unknown => deferred.convex!());
    assert.throws((): unknown => deferred.round!());
  });
});
