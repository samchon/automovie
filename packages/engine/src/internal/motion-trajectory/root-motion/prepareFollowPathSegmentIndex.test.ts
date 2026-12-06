import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IFollowPathSegment } from "./IFollowPathSegment";
import { prepareFollowPathSegmentIndex } from "./prepareFollowPathSegmentIndex";

const stretches = (lengths: readonly number[]): IFollowPathSegment[] => {
  let from: number = 0;
  return lengths.map((length: number): IFollowPathSegment => {
    const segment: IFollowPathSegment = { x: from, z: 0, dirX: 1, dirZ: 0, yawDeg: 90, length, from };
    from += length;
    return segment;
  });
};

describe("prepareFollowPathSegmentIndex", (): void => {
  const index = prepareFollowPathSegmentIndex(stretches([4, 1, 10]));

  test("finds the stretch holding an interior arc length", (): void => {
    assert.equal(index(2), 0);
    assert.equal(index(4.5), 1);
    assert.equal(index(6), 2);
  });

  test("gives a shared boundary to the earlier stretch", (): void => {
    assert.equal(index(4), 0);
    assert.equal(index(5), 1);
  });

  test("clamps before the start and past the end", (): void => {
    assert.equal(index(-1), 0);
    assert.equal(index(0), 0);
    assert.equal(index(15), 2);
    assert.equal(index(99), 2);
  });
});
