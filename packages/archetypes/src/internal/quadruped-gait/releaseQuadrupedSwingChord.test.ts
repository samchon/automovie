import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedHoofTrackStance } from "./IQuadrupedHoofTrackStance";
import { releaseQuadrupedSwingChord } from "./releaseQuadrupedSwingChord";

/** A body a quarter turn about +Y, so its +Z heads along world +X. */
const LANDED: IAutoMovieTransform = {
  translation: { x: 1, y: 0, z: 2 },
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  scale: { x: 1, y: 1, z: 1 },
};

function stance(lifted?: IAutoMovieTransform): IQuadrupedHoofTrackStance {
  return {
    duty: 0.5,
    touchdown: 0,
    release: 1,
    landed: { distance: 0, speed: 3, progress: 0, curvature: 0, reverse: false, placement: LANDED },
    travel: 3,
    ...(lifted === undefined ? {} : { lifted }),
  };
}

describe("releaseQuadrupedSwingChord", (): void => {
  test("reads the release placement a stance carries", (): void => {
    const lifted: IAutoMovieTransform = { translation: { x: 9, y: 0, z: 9 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
    assert.equal(releaseQuadrupedSwingChord(stance(lifted)), lifted);
  });

  test("carries the touchdown placement along its own heading by the travel", (): void => {
    const released: IAutoMovieTransform = releaseQuadrupedSwingChord(stance());
    const expected: IAutoMovieVector3 = { x: 4, y: 0, z: 2 };
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(Math.abs(released.translation[axis] - expected[axis]) < 1e-12, axis);
    assert.equal(released.rotation, LANDED.rotation);
  });
});
