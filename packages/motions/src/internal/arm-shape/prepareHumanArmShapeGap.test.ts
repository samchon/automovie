import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ZERO } from "../reference-frames/ZERO";
import { prepareHumanArmShapeGap } from "./prepareHumanArmShapeGap";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const RADIUS: number = 0.1;

// One sphere of radius 0.1 m whose segment stands 1 m along +x.
function frame(): IAutoMovieMotionHumanArmGeometry.IFrame {
  const bounds: IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry = {
    centre: ZERO,
    radius: 0,
  };
  return {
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
        pose: { position: { x: 1, y: 0, z: 0 }, rotation: IDENTITY },
        shape: {
          id: "ball",
          material: "skin",
          kind: "sphere",
          transform: { position: ZERO, rotation: IDENTITY },
          radius: RADIUS,
        },
        centre: { x: 1, y: 0, z: 0 },
        radius: RADIUS,
      },
    ],
    body: [],
  };
}

describe("prepareHumanArmShapeGap", () => {
  const gap = prepareHumanArmShapeGap(frame(), 0);

  test("reads a point outside the shape as its distance to the surface", () => {
    const point = { x: 2, y: 0, z: 0 };
    assert.ok(Math.abs(gap(point, point) - (1 - RADIUS)) <= 1e-12);
  });

  test("reads a segment through the centre as the negative radius", () => {
    assert.ok(
      Math.abs(gap({ x: 1, y: -1, z: 0 }, { x: 1, y: 1, z: 0 }) + RADIUS) <=
        1e-12,
    );
  });

  test("reads a segment beside the shape at its nearest point", () => {
    // The segment x = 1.5 from y = -1 to y = 1 passes 0.5 m from the centre.
    assert.ok(
      Math.abs(
        gap({ x: 1.5, y: -1, z: 0 }, { x: 1.5, y: 1, z: 0 }) - (0.5 - RADIUS),
      ) <= 1e-12,
    );
  });
});
