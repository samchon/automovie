import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { prepareSolveHullSegment } from "./prepareSolveHullSegment";

describe("prepareSolveHullSegment", () => {
  const solve = prepareSolveHullSegment(
    buildPhysicalHullFaces(
      [0, 1].flatMap((x: number) =>
        [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
      ),
    ),
  );
  const near = (actual: number, expected: number) =>
    assert.ok(Math.abs(actual - expected) < 1e-9);

  test("finds the deepest parameter of a crossing segment", () => {
    // Through the centre from x = -1 to x = 3: deepest at x = 1/2.
    near(solve({ x: -1, y: 0.5, z: 0.5 }, { x: 3, y: 0.5, z: 0.5 }), 0.375);
  });

  test("finds the nearest parameter of a segment apart", () => {
    // (3 - 2t, 1/2, 1 + 2t) lies sqrt((2 - 2t)^2 + (2t)^2) from the edge
    // x = z = 1, least at t = 1/2.
    near(solve({ x: 3, y: 0.5, z: 1 }, { x: 1, y: 0.5, z: 3 }), 0.5);
  });

  test("keeps an endpoint when the segment only moves away", () => {
    near(solve({ x: 2, y: 0.5, z: 3 }, { x: 3, y: 0.5, z: 3 }), 0);
    near(solve({ x: 3, y: 0.5, z: 3 }, { x: 2, y: 0.5, z: 3 }), 1);
  });
});
