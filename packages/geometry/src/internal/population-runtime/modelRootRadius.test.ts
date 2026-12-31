import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModel } from "@automovie/interface";

import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { createModel } from "../test/engine/createModel";
import { modelRootRadius } from "./modelRootRadius";

describe("modelRootRadius", () => {
  const model: IAutoMovieModel = createModel();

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

  test("measures a box or plane by its corners as far as its whole mesh reaches", () => {
    const [part] = model.parts;
    // A quarter turn about z takes the half extents (0.2, 0.3, 0.1) to (0.3, 0.2, 0.1).
    const turned = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const radiusOf = (
      geometry: IAutoMovieModel["parts"][number]["geometry"],
      transform: IAutoMovieModel["parts"][number]["transform"],
    ): number => modelRootRadius({ ...model, parts: [{ ...part!, geometry, transform }] })!;
    const box = { type: "primitive", shape: { type: "box", width: 0.4, height: 0.6, depth: 0.2 } } as const;
    assert.ok(Math.abs(
      radiusOf(box, { translation: { x: 1, y: 2, z: -3 }, rotation: turned, scale: { x: 1, y: 1, z: 1 } }) -
      Math.hypot(1.3, 2.2, 3.1),
    ) <= 1e-12);
    // The same surface as a mesh takes the way that reads each of its vertices.
    for (const geometry of [box, { type: "primitive", shape: { type: "plane", width: 0.4, depth: 0.2 } } as const])
      for (const transform of [
        null,
        { translation: { x: 0.3, y: -0.1, z: 0.2 }, rotation: turned, scale: { x: 1, y: 2, z: 0.5 } },
        { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0.5, y: 0.5, z: -0.5, w: 0.5 }, scale: { x: -3, y: 1, z: 1 } },
      ])
        assert.ok(Math.abs(
          radiusOf(geometry, transform) - radiusOf({ type: "mesh", mesh: realizeGeometry(geometry).mesh }, transform),
        ) <= 1e-12);
  });

  test("reads no size from a model without geometry", () => {
    assert.equal(modelRootRadius({ ...model, parts: [] }), null);
  });
});
