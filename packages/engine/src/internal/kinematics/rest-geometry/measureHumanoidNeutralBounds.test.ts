import type {
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { measureHumanoidNeutralBounds } from "./measureHumanoidNeutralBounds";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function sphere(position: IAutoMovieVector3, radius: number): IAutoMoviePhysicalShape {
  return {
    id: `sphere-${radius}`,
    material: "flesh",
    kind: "sphere",
    radius,
    transform: { position, rotation: IDENTITY },
  };
}

function segment(
  shapes: IAutoMoviePhysicalShape[],
  position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): IAutoMoviePhysicalSegment {
  return {
    bone: "head",
    neutral: { position, rotation: IDENTITY },
    mass: 1,
    centerOfMass: { x: 0, y: 0, z: 0 },
    inertia: { x: 1, y: 1, z: 1 },
    inertiaRotation: IDENTITY,
    shapes,
  };
}

describe("measureHumanoidNeutralBounds", () => {
  test("unions the world bounds of every shape at the neutral frame", () => {
    // Spheres at x = -1 (r 0.5) and x = 2 (r 1), under a neutral lift of 3 m.
    assert.deepEqual(
      measureHumanoidNeutralBounds(
        segment(
          [sphere({ x: -1, y: 0, z: 0 }, 0.5), sphere({ x: 2, y: 0, z: 0 }, 1)],
          { x: 0, y: 3, z: 0 },
        ),
      ),
      {
        min: { x: -1.5, y: 2, z: -1 },
        max: { x: 3, y: 4, z: 1 },
      },
    );
  });

  test("returns the empty box, infinite inward, for a segment without shapes", () => {
    assert.deepEqual(measureHumanoidNeutralBounds(segment([])), {
      min: { x: Infinity, y: Infinity, z: Infinity },
      max: { x: -Infinity, y: -Infinity, z: -Infinity },
    });
  });
});
