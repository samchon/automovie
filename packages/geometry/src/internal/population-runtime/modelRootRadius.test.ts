import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModel } from "@automovie/interface";

import { createModel } from "../test/engine/createModel";
import { modelRootRadius } from "./modelRootRadius";

describe("modelRootRadius", () => {
  const model: IAutoMovieModel = createModel(null);

  test("reaches the farthest corner of a centred box", () => {
    // Half extents 0.2, 0.3 and 0.1 m.
    assert.ok(Math.abs(modelRootRadius(model)! - Math.sqrt(0.14)) <= 1e-12);
  });

  test("follows a part away from the root and to any size", () => {
    const placed = (y: number, scale: number): IAutoMovieModel => ({
      ...model,
      parts: model.parts.map((part) => ({
        ...part,
        transform: { translation: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: scale, y: scale, z: scale } },
      })),
    });
    assert.ok(Math.abs(modelRootRadius(placed(1, 1))! - Math.hypot(0.2, 1.3, 0.1)) <= 1e-12);
    assert.ok(Math.abs(modelRootRadius(placed(0, 1e-3))! - Math.sqrt(0.14) * 1e-3) <= 1e-15);
  });

  test("reads no size from a model without geometry", () => {
    assert.equal(modelRootRadius({ ...model, parts: [] }), null);
  });
});
