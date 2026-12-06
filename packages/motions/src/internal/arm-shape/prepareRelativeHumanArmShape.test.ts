import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRelativeHumanArmShape } from "./prepareRelativeHumanArmShape";

const HALF: number = Math.SQRT1_2;

function placed(position: IAutoMovieVector3, rotation: IAutoMovieQuaternion): IAutoMovieMotionHumanArmGeometry.IShape {
  return {
    bone: "head",
    part: -1,
    pose: { position, rotation },
    shape: {
      id: "s",
      material: "wood",
      kind: "sphere",
      radius: 0.1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    centre: position,
    radius: 0.1,
  };
}

describe("prepareRelativeHumanArmShape", () => {
  // The shape moved by 1 m along +x and turned a quarter about +y since `now`.
  const now = placed({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  const next = placed({ x: 1, y: 0, z: 0 }, { x: 0, y: HALF, z: 0, w: HALF });
  const relative = prepareRelativeHumanArmShape(now, next);

  test("carries the shape's own origin to its earlier place", () => {
    assert.deepEqual(relative({ x: 1, y: 0, z: 0 }).point, { x: 0, y: 0, z: 0 });
  });

  test("keeps a point's coordinates relative to the shape", () => {
    // At `next`, +y is unaffected by the turn about +y; +z of the shape reads +x in the world.
    const up = relative({ x: 1, y: 0.5, z: 0 }).point;
    assert.ok(Math.abs(up.x) <= 1e-12 && Math.abs(up.y - 0.5) <= 1e-12 && Math.abs(up.z) <= 1e-12);
    const side = relative({ x: 1.25, y: 0, z: 0 }).point;
    assert.ok(Math.abs(Math.hypot(side.x, side.y, side.z) - 0.25) <= 1e-12);
  });
});
