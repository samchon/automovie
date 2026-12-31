import type {
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutPlace } from "./cutPlace";

const STEP: number = 2 ** -52;

describe("cutPlace", () => {
  it("reads the direction of a site on a face that is narrower than the rounding of its products", () => {
    const p: IAutoMovieVector2 = { x: 0, y: 0 };
    const q: IAutoMovieVector2 = { x: 2, y: 2 - 2 * STEP };
    const r: IAutoMovieVector2 = { x: 0, y: 2 };
    const h: IAutoMovieVector2 = { x: 1 + STEP, y: 1 };
    const panel: IAutoMovieGarmentPanel = {
      id: "panel",
      grain: { x: 0, y: 1 },
      edges: [{ id: "rim", allowance: 0, opening: "rim", points: [p, q, r, p] }],
    };
    const topology: IAutoMovieGarmentTopology = {
      flat: [p, q, h],
      panels: ["panel", "panel", "panel"],
      particles: [0, 1, 2],
      indices: [0, 1, 2],
      masses: [1, 1, 1],
      seams: [],
      rims: [],
    };
    const site = cutPlace(
      { id: "pad", type: "surface", side: "outer", depth: null, place: { type: "mark", panel: "panel", point: p, along: { x: 1, y: 0 } } },
      topology,
      [panel],
      1e-12,
    );
    assert.ok(site.type === "face");
    assert.deepEqual(site.weights, [1, 0, 0]);
    // Twice the area is 2 - (2 - 2e)(1 + e) = 2e² = 2^-103. With u = 1 / 2e² and v = -(2 - 2e) / 2e²,
    // u Q + v H = (1, 0).
    assert.deepEqual(site.along, [2 ** 103, -(2 - 2 * STEP) * 2 ** 103]);
  });
});
