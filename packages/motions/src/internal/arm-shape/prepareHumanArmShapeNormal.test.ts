import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ZERO } from "../reference-frames/ZERO";
import { prepareHumanArmShapeNormal } from "./prepareHumanArmShapeNormal";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const CENTRE: IAutoMovieVector3 = { x: 1, y: 2, z: 0 };

// One sphere of radius 1/4 m about (1, 2, 0).
const bounds: IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry = {
  centre: ZERO,
  radius: 0,
};
const frame: IAutoMovieMotionHumanArmGeometry.IFrame = {
  reach: { upper: 0, lower: 0, hand: 0 },
  parent: { position: ZERO, rotation: IDENTITY },
  tip: ZERO,
  surface: [],
  bounds: { upper: bounds, lower: bounds, hand: bounds },
  related: [],
  resting: [],
  colliders: [],
  shapes: [
    {
      bone: "chest",
      part: 0,
      pose: { position: CENTRE, rotation: IDENTITY },
      shape: {
        id: "ball",
        material: "skin",
        kind: "sphere",
        transform: { position: ZERO, rotation: IDENTITY },
        radius: 1 / 4,
      },
      centre: CENTRE,
      radius: 1 / 4,
    },
  ],
  body: [],
};

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return (
    Math.abs(a.x - b.x) <= 1e-12 &&
    Math.abs(a.y - b.y) <= 1e-12 &&
    Math.abs(a.z - b.z) <= 1e-12
  );
}

describe("prepareHumanArmShapeNormal", () => {
  const normal = prepareHumanArmShapeNormal(frame, 0);

  test("points a sphere's normal from its centre through the point", () => {
    assert.ok(close(normal({ x: 1, y: 3, z: 0 }), { x: 0, y: 1, z: 0 }));
    // (3, 4) / 5 off the centre.
    assert.ok(
      close(normal({ x: 1 + 0.6, y: 2, z: 0.8 }), { x: 0.6, y: 0, z: 0.8 }),
    );
  });

  test("reads the outward normal from inside the shape as well", () => {
    assert.ok(close(normal({ x: 1.1, y: 2, z: 0 }), { x: 1, y: 0, z: 0 }));
  });
});
