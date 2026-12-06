import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { segmentsMeet } from "./segmentsMeet";

const p = (x: number, z: number) => ({ x, y: 0, z });

describe("segmentsMeet", (): void => {
  test("detects a proper crossing in the XZ plane, ignoring Y", (): void => {
    assert.equal(segmentsMeet(p(0, 0), p(2, 2), { x: 0, y: 9, z: 2 }, p(2, 0)), true);
  });

  test("counts touching and collinear overlap, not disjoint or parallel segments", (): void => {
    assert.equal(segmentsMeet(p(0, 0), p(2, 0), p(1, 0), p(1, 5)), true);
    assert.equal(segmentsMeet(p(0, 0), p(2, 0), p(1, 0), p(3, 0)), true);
    assert.equal(segmentsMeet(p(0, 0), p(1, 0), p(2, 0), p(3, 0)), false);
    assert.equal(segmentsMeet(p(0, 0), p(2, 0), p(0, 1), p(2, 1)), false);
    assert.equal(segmentsMeet(p(0, 0), p(1, 1), p(2, 0), p(3, -5)), false);
  });
});
