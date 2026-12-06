import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../../tooling/test-runner/src/support/unit";
import { wardrobeTransferDuration } from "./wardrobeTransferDuration";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("wardrobeTransferDuration", () => {
  test("lasts 0.25 + 0.5 D seconds for D metres between the keys", () => {
    // The free-space rule (Fitts 1954, provisional constants): exact for these
    // dyadic distances along one axis and along a 3-4-5 diagonal of 0.625 m.
    for (const [to, seconds] of [
      [point(0, 0, 0), 0.25],
      [point(0.5, 0, 0), 0.5],
      [point(0, -1.5, 0), 1],
      [point(0.375, 0, 0.5), 0.5625],
    ] as const)
      assert.equal(wardrobeTransferDuration(at(point(0, 0, 0)), at(to)), seconds);
  });

  test("reads the keys' positions alone, in either order", () => {
    const turned: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const a: IAutoMovieRigidTransform = at(point(1, 2, 3));
    const b: IAutoMovieRigidTransform = at(point(1, 2, 4), turned);

    assert.equal(wardrobeTransferDuration(a, b), 0.75);
    assert.equal(wardrobeTransferDuration(b, a), 0.75);
    assert.equal(wardrobeTransferDuration(b, at(point(1, 2, 4))), 0.25);
  });
});

function point(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

function at(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = IDENTITY,
): IAutoMovieRigidTransform {
  return { position, rotation };
}
