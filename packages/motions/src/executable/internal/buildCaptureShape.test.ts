import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { buildCaptureShape } from "./buildCaptureShape";

const BASE = {
  id: "part",
  material: "wood",
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

test("draws every kind of physical shape at its own size", () => {
  const shapes: readonly (readonly [IAutoMoviePhysicalShape, readonly [number, number, number]])[] = [
    [{ ...BASE, kind: "sphere", radius: 0.5 }, [1, 1, 1]],
    [{ ...BASE, kind: "capsule", radius: 0.25, halfLength: 0.5 }, [0.5, 1.5, 0.5]],
    [{ ...BASE, kind: "box", halfExtents: { x: 0.5, y: 1, z: 1.5 } }, [1, 2, 3]],
    [{
      ...BASE, kind: "hull",
      points: [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 0, y: 3, z: 0 }, { x: 0, y: 0, z: 4 }],
    }, [2, 3, 4]],
  ];
  for (const [shape, size] of shapes) {
    const geometry = buildCaptureShape(shape);
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    [max.x - min.x, max.y - min.y, max.z - min.z].forEach((length, axis) => {
      assert.ok(Math.abs(length - size[axis]!) < 1e-6, `${shape.kind} axis ${axis}: ${length}`);
    });
    geometry.dispose();
  }
});
