import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieVector3,
} from "@automovie/interface";

import { attachPhysicalProfileHulls } from "./attachPhysicalProfileHulls";

describe("attachPhysicalProfileHulls", () => {
  const cube: IAutoMovieVector3[] = [0, 1].flatMap((x: number) =>
    [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
  );

  test("derives missing hulls lazily per shape instance without mutating the source profile", () => {
    const raw: IAutoMoviePhysicalShapeHull = {
      id: "body",
      material: "skin",
      kind: "hull",
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: cube,
    };
    const profile: IAutoMoviePhysicalProfile = {
      id: "cube",
      mass: 1,
      centerOfMass: { x: 0.5, y: 0.5, z: 0.5 },
      segments: [
        {
          bone: "hips",
          neutral: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          mass: 1,
          centerOfMass: { x: 0.5, y: 0.5, z: 0.5 },
          inertia: { x: 1, y: 1, z: 1 },
          inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
          shapes: [raw],
        },
      ],
      joints: [],
      collisionExclusions: [],
      materials: [],
      provenance: "test",
    };

    const attached: IAutoMoviePhysicalProfile = attachPhysicalProfileHulls(profile);
    const attachedShape: IAutoMoviePhysicalShapeHull = attached.segments[0]!
      .shapes[0]! as IAutoMoviePhysicalShapeHull;
    assert.equal(raw.hull, undefined);
    // Descriptor is enumerable and lazy before first read.
    const before = Object.getOwnPropertyDescriptor(attachedShape, "hull");
    assert.equal(before?.enumerable, true);
    assert.equal(typeof before?.get, "function");
    // First read derives the exact 6-face hull and materializes it as a data property.
    const hull = attachedShape.hull!;
    assert.equal(hull.faces.length, 6);
    assert.equal(hull.vertices.length, 8);
    assert.equal(attachedShape.hull, hull);
    const after = Object.getOwnPropertyDescriptor(attachedShape, "hull");
    assert.equal(after?.value, hull);
    assert.equal(after?.get, undefined);
  });
});
