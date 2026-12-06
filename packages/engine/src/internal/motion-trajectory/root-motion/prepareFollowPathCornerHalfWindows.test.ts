import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IFollowPathSegment } from "./IFollowPathSegment";
import { prepareFollowPathCornerHalfWindows } from "./prepareFollowPathCornerHalfWindows";

const stretches = (lengths: readonly number[]): IFollowPathSegment[] => {
  let from: number = 0;
  return lengths.map((length: number): IFollowPathSegment => {
    const segment: IFollowPathSegment = { x: from, z: 0, dirX: 1, dirZ: 0, yawDeg: 90, length, from };
    from += length;
    return segment;
  });
};

describe("prepareFollowPathCornerHalfWindows", (): void => {
  test("gives the path start no corner", (): void => {
    assert.deepEqual(prepareFollowPathCornerHalfWindows(stretches([3]), 1), [0]);
  });

  test("caps each half window by half the turn window and half of each adjoining stretch", (): void => {
    assert.deepEqual(prepareFollowPathCornerHalfWindows(stretches([4, 1, 10, 10]), 3), [0, 0.5, 0.5, 1.5]);
  });
});
