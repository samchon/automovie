import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMoviePhysicalShape, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import type { IShapeFrame } from "./IShapeFrame";
import { shapeFrame } from "./shapeFrame";

const QUARTER_Y: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
const QUARTER_X: IAutoMovieQuaternion = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };

const SHAPE: IAutoMoviePhysicalShape = {
  kind: "sphere",
  id: "head",
  material: "skin",
  radius: 0.1,
  transform: { position: { x: 1, y: 0, z: 0 }, rotation: QUARTER_X },
};

test("places the shape's centre through the pose", () => {
  const frame: IShapeFrame = shapeFrame(
    { position: { x: 2, y: 3, z: 4 }, rotation: QUARTER_Y },
    SHAPE,
  );
  // A quarter turn about +Y carries +X to -Z.
  assert.ok(Math.abs(frame.centre.x - 2) < 1e-12);
  assert.ok(Math.abs(frame.centre.y - 3) < 1e-12);
  assert.ok(Math.abs(frame.centre.z - 3) < 1e-12);
  assert.equal(frame.shape, SHAPE);
});

test("holds the inverse of the shape's world rotation", () => {
  const frame: IShapeFrame = shapeFrame(
    { position: { x: 0, y: 0, z: 0 }, rotation: QUARTER_Y },
    SHAPE,
  );
  const world: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(QUARTER_Y, QUARTER_X);
  for (const v of [
    { x: 1, y: 0, z: 0 },
    { x: 0.3, y: -0.7, z: 2 },
  ] as const) {
    const back: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.inverse,
      AutoMovieEngineQuaternion.rotateVector(world, v),
    );
    assert.ok(Math.abs(back.x - v.x) + Math.abs(back.y - v.y) + Math.abs(back.z - v.z) < 1e-12);
  }
});
