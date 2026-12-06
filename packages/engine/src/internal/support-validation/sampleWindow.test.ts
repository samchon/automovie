import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sampleWindow } from "./sampleWindow";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function readPose(t: number): IAutoMovieResolvedBone[] {
  return [
    { bone: "hips", localRotation: IDENTITY, worldPosition: { x: 0, y: 1, z: 0 }, worldRotation: IDENTITY },
    { bone: "leftFoot", localRotation: IDENTITY, worldPosition: { x: t, y: 0, z: 0 }, worldRotation: IDENTITY },
  ];
}

describe("sampleWindow", (): void => {
  test("the window is sampled at the rate with both ends kept, reading the given bone", (): void => {
    assert.deepEqual(
      sampleWindow({ bone: "leftFoot", start: 1, end: 1.25 }, 10, 1, readPose).map(
        ({ time, position }) => [time, position.x],
      ),
      [
        [1, 1],
        [1.1, 1.1],
        [1.2, 1.2],
        [1.25, 1.25],
      ],
    );
  });

  test("a zero-width window is one sample", (): void => {
    assert.deepEqual(sampleWindow({ bone: "leftFoot", start: 2, end: 2 }, 30, 0, readPose), [
      { time: 2, position: { x: 0, y: 1, z: 0 } },
    ]);
  });
});
