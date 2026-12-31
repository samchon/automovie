import type { IAutoMovieModelShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { coverShape } from "./coverShape";

test("a cover grows a shape by its thickness on each covered side, and two covers as one of both", (): void => {
  const grown: readonly (readonly [IAutoMovieModelShape, IAutoMovieModelShape])[] = [
    [{ type: "box", width: 1, height: 2, depth: 3 }, { type: "box", width: 1.5, height: 2.5, depth: 3.5 }],
    [{ type: "sphere", radius: 1 }, { type: "sphere", radius: 1.25 }],
    // The length of a capsule leaves out its round ends, which grow with the radius.
    [{ type: "capsule", radius: 1, height: 2 }, { type: "capsule", radius: 1.25, height: 2 }],
    [{ type: "cylinder", radius: 1, height: 2 }, { type: "cylinder", radius: 1.25, height: 2 }],
    [
      { type: "tube", stations: [{ y: 0, outer: 1, inner: 0.5 }, { y: 2, outer: 0.75 }] },
      { type: "tube", stations: [{ y: 0, outer: 1.25, inner: 0.5 }, { y: 2, outer: 1 }] },
    ],
  ];
  for (const [shape, outside] of grown) {
    assert.deepEqual(coverShape(shape, 0.25), outside);
    const first: IAutoMovieModelShape | null = coverShape(shape, 0.125);
    assert.ok(first);
    assert.deepEqual(coverShape(first, 0.125), outside);
  }
  // The outside of a covered cone is no cone of the same kind.
  assert.equal(coverShape({ type: "cone", radius: 1, height: 2 }, 0.25), null);
});
