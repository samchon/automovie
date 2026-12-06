import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSortedPlanarHull } from "./prepareSortedPlanarHull";

describe("prepareSortedPlanarHull", () => {
  const walk = prepareSortedPlanarHull("u", "v");

  test("walks a sorted square counter-clockwise from its least corner", () => {
    const points = [
      { u: 0, v: 0 },
      { u: 0, v: 1 },
      { u: 0.5, v: 0.5 },
      { u: 1, v: 0 },
      { u: 1, v: 1 },
    ];
    assert.deepEqual(walk(points), [points[0], points[3], points[4], points[1]]);
  });

  test("drops interior points of a straight run and keeps its ends", () => {
    const points = [
      { u: 0, v: 0 },
      { u: 1, v: 0 },
      { u: 2, v: 0 },
      { u: 1, v: 2 },
    ];
    // (1, 0) lies on the lower edge; sorted order is (0,0), (1,0), (1,2), (2,0).
    const sorted = [points[0]!, points[1]!, points[3]!, points[2]!];
    assert.deepEqual(walk(sorted), [points[0], points[2], points[3]]);
  });

  test("keeps the input records by identity", () => {
    const a = { u: 0, v: 0, id: "a" };
    const b = { u: 1, v: 0, id: "b" };
    const c = { u: 0, v: 1, id: "c" };
    const hull = walk([a, c, b]);
    assert.ok(hull.includes(a) && hull.includes(b) && hull.includes(c));
  });
});
