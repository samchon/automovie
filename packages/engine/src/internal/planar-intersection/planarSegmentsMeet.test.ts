import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMoviePlanarPoint } from "@automovie/interface";
import { planarSegmentsMeet } from "./planarSegmentsMeet";

const p = (x: number, y: number): IAutoMoviePlanarPoint => ({ x, y }) as IAutoMoviePlanarPoint;

describe("planarSegmentsMeet", () => {
  test("detects a proper crossing and rejects separated segments", () => {
    assert.equal(planarSegmentsMeet(p(0, 0), p(2, 2), p(0, 2), p(2, 0)), true);
    assert.equal(planarSegmentsMeet(p(0, 0), p(1, 1), p(0, 2), p(0.9, 1.1)), false);
    assert.equal(planarSegmentsMeet(p(0, 0), p(2, 0), p(0, 1), p(2, 1)), false);
  });

  test("counts an endpoint touching the other segment as meeting", () => {
    assert.equal(planarSegmentsMeet(p(0, 0), p(2, 0), p(1, 0), p(1, 5)), true);
    assert.equal(planarSegmentsMeet(p(0, 0), p(2, 0), p(2, 0), p(3, 1)), true);
  });

  test("meets collinear segments only where their spans overlap", () => {
    assert.equal(planarSegmentsMeet(p(0, 0), p(2, 0), p(1, 0), p(3, 0)), true);
    assert.equal(planarSegmentsMeet(p(0, 0), p(1, 0), p(2, 0), p(3, 0)), false);
  });
});
