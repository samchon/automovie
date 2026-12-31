import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { shiftPhysicalHullFaces } from "../convex-hull/physical-hull/shiftPhysicalHullFaces";
import { prepareLowestFromShapeFrame } from "./prepareLowestFromShapeFrame";
import { preparePhysicalShapeBounds } from "./preparePhysicalShapeBounds";
import { preparePhysicalShapeBoundsFromFrame } from "./preparePhysicalShapeBoundsFromFrame";
import { preparePhysicalShapeBoundsLowest } from "./preparePhysicalShapeBoundsLowest";
import { preparePhysicalShapeBoundsLowestFromParent } from "./preparePhysicalShapeBoundsLowestFromParent";

describe("physical shape bounds", () => {
  it("shares one frame and one radius across outward sphere queries", () => {
    const frame = { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    let frames = 0, radii = 0;
    const read = preparePhysicalShapeBounds({
      id: "ball", kind: "sphere", material: "wood",
      get transform() { ++frames; return frame; },
      get radius() { ++radii; return 1; },
    }, true);
    assert.equal(read(frame).max.x, 3);
    const turned = read({ ...frame, rotation: { x: 0, y: 0, z: 1, w: 0 } });
    assert.ok(turned.min.x <= -1 && turned.max.x >= 1);
    assert.deepEqual([frames, radii], [1, 1]);
  });

  it("encloses a local offset smaller than the parent translation tick in broad phase", () => {
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    const frame = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation });
    for (const sign of [-1, 1]) {
      const shift = sign * 2 ** -54;
      const ball: IAutoMoviePhysicalShape = {
        id: "ball", material: "wood", kind: "sphere", radius: 1, transform: frame(shift),
      };
      const box = preparePhysicalShapeBounds(ball, true)(frame(-sign));
      assert.ok(sign < 0 ? box.min.x <= shift : box.max.x >= shift);
      const measured = preparePhysicalShapeBounds(ball)(frame(-sign));
      assert.equal(sign < 0 ? measured.min.x : measured.max.x, 0);
    }
  });

  it("takes an independent vertex snapshot on preparation after an edit and undo", () => {
    const transform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const source = buildPhysicalHullFaces([
      { x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 0 },
    ]);
    for (const hull of [source, shiftPhysicalHullFaces(source, transform.position)]) {
      const shape: IAutoMoviePhysicalShapeHull = {
        id: "tetra", material: "wood", transform, kind: "hull", points: [...hull.vertices], hull,
      };
      const corner = hull.vertices.find((p) => p.y === -1)!;
      const snapshot = () => {
        const world = preparePhysicalShapeBounds(shape);
        const local = preparePhysicalShapeBoundsFromFrame(shape);
        const parent = preparePhysicalShapeBoundsLowestFromParent(shape);
        const lowest = prepareLowestFromShapeFrame(shape);
        return () => [
          world(transform).min.y,
          local(transform.position, transform.rotation).min.y,
          parent(0, transform.rotation),
          lowest(0, transform.rotation),
        ];
      };
      const retained = snapshot();
      for (const y of [-1, -3, -1]) {
        corner.y = y;
        const current = snapshot();
        assert.deepEqual(current(), [y, y, y, y]);
        assert.deepEqual(retained(), [-1, -1, -1, -1]);
      }
    }
  });

  it("keeps the analytically known minimum Y for each kind across the three readers", () => {
    const own: IAutoMovieRigidTransform = {
      position: { x: 2, y: 3, z: 4 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const pose: IAutoMovieRigidTransform = {
      position: { x: 10, y: 20, z: 30 },
      rotation: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
    };
    const basic = { id: "shape", material: "solid", transform: own };
    const cases: readonly [IAutoMoviePhysicalShape, number][] = [
      [{ ...basic, kind: "sphere", radius: 0.5 }, 21.5],
      [{ ...basic, kind: "capsule", radius: 0.5, halfLength: 1 }, 21.5],
      [{ ...basic, kind: "box", halfExtents: { x: 2, y: 4, z: 8 } }, 20],
      [
        {
          ...basic,
          kind: "hull",
          points: [
            { x: -3, y: 0, z: 0 },
            { x: 0, y: 2, z: 0 },
            { x: 0, y: 0, z: 1 },
            { x: 1, y: 0, z: 0 },
          ],
        },
        19,
      ],
    ];
    for (const [shape, minimum] of cases) {
      assert.equal(preparePhysicalShapeBounds(shape)(pose).min.y, minimum);
      assert.equal(preparePhysicalShapeBoundsLowest(shape)(pose), minimum);
      assert.equal(
        preparePhysicalShapeBoundsLowestFromParent(shape)(
          pose.position.y,
          pose.rotation,
        ),
        minimum,
      );
    }
  });

  it("reads each rotated hull point before handing the callback its owned offset", () => {
    const hull: IAutoMoviePhysicalShapeHull = {
      id: "hull",
      kind: "hull",
      material: "solid",
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 3 },
      ],
    };
    const offsets: IAutoMovieVector3[] = [];
    const bound = preparePhysicalShapeBoundsFromFrame(hull)(
      { x: 4, y: 5, z: 6 },
      { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
      (offset) => {
        offsets.push({ ...offset });
        offset.x = 100;
      },
    );
    assert.deepEqual(bound, {
      min: { x: 4, y: 5, z: 6 },
      max: { x: 7, y: 7, z: 7 },
    });
    assert.deepEqual(offsets, [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 2, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 3, y: 0, z: 0 },
    ]);
  });
});
