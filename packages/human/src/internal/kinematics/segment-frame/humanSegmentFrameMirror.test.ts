import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanSegmentFrame } from "../../../typings/IAutoMovieHumanSegmentFrame";
import { humanSegmentFrameMirror } from "./humanSegmentFrameMirror";

// Signed zeros from the reflection compare equal here.
const same = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): boolean => a.every((x: number, k: number): boolean => x === b[k]);
const determinant = ([x, y, z]: IAutoMovieHumanSegmentFrame["axes"]): number =>
  x[0] * (y[1] * z[2] - y[2] * z[1]) - y[0] * (x[1] * z[2] - x[2] * z[1]) + z[0] * (x[1] * y[2] - x[2] * y[1]);

const FRAME: IAutoMovieHumanSegmentFrame = {
  origin: [7, 22, 35],
  axes: [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
};

describe("humanSegmentFrameMirror", () => {
  test("reflects the origin, X and Y in z = 0 and negates the reflected Z", () => {
    const twin: IAutoMovieHumanSegmentFrame = humanSegmentFrameMirror(FRAME);
    assert.ok(same(twin.origin, [7, 22, -35]));
    assert.ok(same(twin.axes[0], [0, 1, 0]));
    assert.ok(same(twin.axes[1], [0, 0, -1]));
    assert.ok(same(twin.axes[2], [-1, 0, 0]));
  });

  test("keeps the twin right-handed and returns the frame when applied twice", () => {
    const twin: IAutoMovieHumanSegmentFrame = humanSegmentFrameMirror(FRAME);
    assert.equal(determinant(twin.axes), 1);
    const back: IAutoMovieHumanSegmentFrame = humanSegmentFrameMirror(twin);
    assert.ok([back.origin, ...back.axes].every((v, i: number): boolean => same(v, [FRAME.origin, ...FRAME.axes][i]!)));
  });
});
