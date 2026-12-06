import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareClosestSegment } from "./prepareClosestSegment";
import { solveClosestSegmentParameters } from "./solveClosestSegmentParameters";

const v = (x: number, y: number, z: number) => ({ x, y, z });

/** The two parameters of a solution. */
function st(along: { s: number; t: number } | null): [number, number] | null {
  return along === null ? null : [along.s, along.t];
}

describe("solveClosestSegmentParameters", () => {
  test("meets skew segments at their common perpendicular", () => {
    // x-axis segment [0, 4] and a z-parallel segment over x = 1, y = 2: the
    // perpendicular foot is (1, 0, 0) on the first, (1, 2, 0) on the second.
    const along = solveClosestSegmentParameters(
      prepareClosestSegment(v(0, 0, 0), v(4, 0, 0)),
      prepareClosestSegment(v(1, 2, -3), v(1, 2, 1)),
    );
    assert.deepEqual(st(along), [0.25, 0.75]);
  });

  test("clamps to the nearer ends when the perpendicular falls outside both", () => {
    // Collinear on x, [0, 1] then [3, 5]: the gap is between s = 1 and t = 0.
    const along = solveClosestSegmentParameters(
      prepareClosestSegment(v(0, 0, 0), v(1, 0, 0)),
      prepareClosestSegment(v(3, 0, 0), v(5, 0, 0)),
    );
    assert.deepEqual(st(along), [1, 0]);
  });

  test("breaks a tie on overlapping parallel segments toward the lower parameters", () => {
    // [0, 2] and [1, 3] at y = 1 are 1 m apart along their whole overlap; the
    // first tied pair is s = 0.5, t = 0.
    const along = solveClosestSegmentParameters(
      prepareClosestSegment(v(0, 0, 0), v(2, 0, 0)),
      prepareClosestSegment(v(1, 1, 0), v(3, 1, 0)),
    );
    assert.deepEqual(st(along), [0.5, 0]);
  });

  test("projects a point segment onto the other", () => {
    const along = solveClosestSegmentParameters(
      prepareClosestSegment(v(3, 7, 0), v(3, 7, 0)),
      prepareClosestSegment(v(0, 0, 0), v(10, 0, 0)),
    );
    assert.deepEqual(st(along), [0, 0.3]);
  });

  test("answers null only when both segments are the same point", () => {
    const point = prepareClosestSegment(v(1, 2, 3), v(1, 2, 3));
    assert.equal(solveClosestSegmentParameters(point, point), null);
    assert.notEqual(
      solveClosestSegmentParameters(point, prepareClosestSegment(v(1, 2, 4), v(1, 2, 4))),
      null,
    );
  });

  test("refuses a difference that overflows binary64", () => {
    assert.throws(
      () =>
        solveClosestSegmentParameters(
          prepareClosestSegment(v(-1e308, 0, 0), v(-1e308, 0, 0)),
          prepareClosestSegment(v(1e308, 0, 0), v(1e308, 0, 0)),
        ),
      /overflow/,
    );
  });
});
