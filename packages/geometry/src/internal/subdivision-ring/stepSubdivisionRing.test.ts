import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSubdivisionRing } from "@automovie/interface";

import { stepSubdivisionRing } from "./stepSubdivisionRing";

/** A flat valence-four ring whose centre alone is lifted to z = 1. */
const RING: IAutoMovieSubdivisionRing = {
  centre: [0, 0, 1],
  edges: [1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0],
  diagonals: [1, 1, 0, -1, 1, 0, -1, -1, 0, 1, -1, 0],
  sharpness: [0, 0, 0, 0],
};

describe("stepSubdivisionRing", () => {
  test("refines a smooth ring by the face, edge and vertex rules", () => {
    const step = stepSubdivisionRing(RING);
    // Face point: the quad mean (1 + 0 + 1 + 0) / 4, (0 + 1 + 1 + 0) / 4, 1/4.
    assert.deepEqual(step.diagonals.slice(0, 3), [0.5, 0.5, 0.25]);
    // Edge point: centre, edge end and two face points averaged.
    assert.deepEqual(step.edges.slice(0, 3), [0.5, 0, 0.375]);
    // Centre: 1/2 of itself and 1/16 of each face point's height 1/4.
    assert.deepEqual(step.centre, [0, 0, 0.5625]);
    assert.deepEqual(step.sharpness, [0, 0, 0, 0]);
  });

  test("splits crease edges at their midpoints and decays their sharpness for the next step", () => {
    const step = stepSubdivisionRing({ ...RING, sharpness: [2, 0, 2, 0] });
    assert.deepEqual(step.sharpness, [1, 0, 1, 0]);
    assert.deepEqual(step.edges.slice(0, 3), [0.5, 0, 0.5]);
    // Crease mask 3/4, 1/8, 1/8 over heights 1, 0, 0.
    assert.deepEqual(step.centre, [0, 0, 0.75]);
  });
});
