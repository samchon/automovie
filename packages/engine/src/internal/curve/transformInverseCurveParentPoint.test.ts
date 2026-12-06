import type { AutoMovieVector3Tuple, IAutoMovieCurveHierarchyFrame64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { transformInverseCurveParentPoint } from "./transformInverseCurveParentPoint";

const frames = new Map<string, IAutoMovieCurveHierarchyFrame64>([
  ["root", { bone: "root", parent: null, rotation: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], translationMm: [1, 2, 3] }],
]);

describe("transformInverseCurveParentPoint", () => {
  test("removes the translation, then rotates back through the context", () => {
    const seen: [string, Readonly<AutoMovieVector3Tuple>][] = [];
    const context = {
      inverseDirection(bone: string, vector: Readonly<AutoMovieVector3Tuple>): Readonly<AutoMovieVector3Tuple> {
        seen.push([bone, vector]);
        return [vector[1], -vector[0], vector[2]];
      },
    };
    assert.deepEqual(transformInverseCurveParentPoint(frames, context, "root", [2, 2, 2]), [0, -1, -1]);
    assert.deepEqual(seen, [["root", [1, 0, -1]]]);
  });

  test("refuses an unknown bone", () => {
    assert.throws(
      () => transformInverseCurveParentPoint(frames, { inverseDirection: (_b, v) => v }, "ghost", [0, 0, 0]),
      /Unknown bone/,
    );
  });
});
