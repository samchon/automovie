import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { preparePosedSegmentBone } from "./preparePosedSegmentBone";

const segment = {
  bone: "spine" as const,
  mass: 1,
  point: { x: 0, y: 0, z: 0 },
  inertia: { x: 0, y: 0, z: 0 },
  axes: { x: 0, y: 0, z: 0, w: 1 },
};

describe("preparePosedSegmentBone", (): void => {
  test("reads the posed bone at the prepared index", (): void => {
    const bone: IAutoMovieResolvedBone = {
      bone: "spine",
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition: { x: 0, y: 1, z: 0 },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const bones: IAutoMovieResolvedBone[] = [];
    bones[1] = bone;
    assert.equal(preparePosedSegmentBone(segment, 1)(bones), bone);
  });

  test("refuses a pose that lacks the segment's bone, naming it", (): void => {
    assert.throws((): unknown => preparePosedSegmentBone(segment, 1)([]), /needs the posed bone spine/);
  });
});
