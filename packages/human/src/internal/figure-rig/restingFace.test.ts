import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { restingFace } from "./restingFace";

const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** A runner 0.08 m wide whose flat face of 0.2 m ends in a rise at both ends. */
const PROFILE: readonly (readonly [z: number, y: number])[] = [
  [0, 0], [0.05, 0], [0.13, 0], [0.2, 0], [0.24, 0.03], [0.2, 0.09], [0, 0.12], [-0.02, 0.02],
];

function runner(place: (point: IAutoMovieVector3) => IAutoMovieVector3): readonly IAutoMovieVector3[] {
  return PROFILE.flatMap(([z, y]) => [0.01, 0.09].map((x) => place({ x, y, z })));
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(nclose(actual[axis], expected[axis], 0.001), `${axis}: ${actual[axis]} is not ${expected[axis]}`);
}

describe("The face on which a part rests", (): void => {
  test("a level face has its own length, its middle and its normal down", (): void => {
    const { frame, width, length } = restingFace(runner((point) => point), DOWN, AHEAD);
    assert.ok(nclose(width, 0.08, 0.001) && nclose(length, 0.2, 0.001));
    near(frame.position, { x: 0.05, y: 0, z: 0.1 });
    near(AutoMovieGeometryQuaternion.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }), DOWN);
    near(AutoMovieGeometryQuaternion.rotateVector(frame.rotation, { x: 0, y: 0, z: 1 }), AHEAD);
  });

  test("a part that is pitched and moved carries its face with it", (): void => {
    const moved = {
      position: { x: 0.3, y: -0.7, z: 0.2 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(20),
    };
    const { frame, length } = restingFace(runner(AutoMovieGeometryRigidTransform.preparePoint(moved)), DOWN, AHEAD);
    assert.ok(nclose(length, 0.2, 0.001));
    near(frame.position, AutoMovieGeometryRigidTransform.preparePoint(moved)({ x: 0.05, y: 0, z: 0.1 }));
    near(
      AutoMovieGeometryQuaternion.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }),
      AutoMovieGeometryQuaternion.rotateVector(moved.rotation, DOWN),
    );
  });

  test("rounding of the points does not break the face", (): void => {
    // The last digit of a coordinate near 1 falls either way along the face.
    const noisy = runner(({ x, y, z }) => ({ x, y: 1 + y + (z === 0.05 || z === 0.13 ? -Number.EPSILON : 0), z }));
    assert.ok(nclose(restingFace(noisy, DOWN, AHEAD).length, 0.2, 0.001));
  });

  test("a part without an extent ahead has no face", (): void => {
    assert.throws(() => restingFace([{ x: 0, y: 0, z: 1 }, { x: 0, y: 2, z: 1 }], DOWN, AHEAD));
  });
});
