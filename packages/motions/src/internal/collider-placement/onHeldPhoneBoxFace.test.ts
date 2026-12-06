import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMoviePhysicalShapeBox } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { onHeldPhoneBoxFace } from "./onHeldPhoneBoxFace";

describe("onHeldPhoneBoxFace", () => {
  // The face test reads only the box's transform and half extents.
  const box = (rotation = AutoMovieEngineQuaternion.identity()): IAutoMoviePhysicalShapeBox =>
    ({
      kind: "box",
      transform: { position: { x: 1, y: 1, z: 0 }, rotation },
      halfExtents: { x: 0.035, y: 0.075, z: 0.004 },
    }) as IAutoMoviePhysicalShapeBox;

  test("finds a point on a face facing out along that face's axis", () => {
    assert.equal(onHeldPhoneBoxFace(box(), { x: 1.01, y: 1.02, z: 0.004 }, { x: 0, y: 0, z: 1 }), true);
    assert.equal(onHeldPhoneBoxFace(box(), { x: 1.01, y: 1.02, z: -0.004 }, { x: 0, y: 0, z: -1 }), true);
    assert.equal(onHeldPhoneBoxFace(box(), { x: 1.035, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }), true);
  });

  test("rejects a face point whose normal faces the other way or slants", () => {
    assert.equal(onHeldPhoneBoxFace(box(), { x: 1, y: 1, z: 0.004 }, { x: 0, y: 0, z: -1 }), false);
    assert.equal(onHeldPhoneBoxFace(box(), { x: 1, y: 1, z: 0.004 }, { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 }), false);
  });

  test("rejects a point inside the box or beyond its faces", () => {
    assert.equal(onHeldPhoneBoxFace(box(), { x: 1, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }), false);
    assert.equal(onHeldPhoneBoxFace(box(), { x: 1.1, y: 1, z: 0.004 }, { x: 0, y: 0, z: 1 }), false);
  });

  test("reads the face in the box's own turned frame", () => {
    // A quarter turn about +Y carries the box's +Z face onto world +X.
    const turned = box(AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90));
    assert.equal(onHeldPhoneBoxFace(turned, { x: 1.004, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }), true);
    assert.equal(onHeldPhoneBoxFace(turned, { x: 1, y: 1, z: 0.004 }, { x: 0, y: 0, z: 1 }), false);
  });
});
