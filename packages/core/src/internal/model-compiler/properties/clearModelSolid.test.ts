import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareLocalPoint } from "../../rigid-transforms/rigidTransform/prepareLocalPoint";
import { normalize } from "../../rotation/quaternion/normalize";
import { createModelCell } from "../shapes/createModelCell";
import { createModelPrimitive } from "../shapes/createModelPrimitive";
import { clearModelSolid } from "./clearModelSolid";

const LEVEL: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };

/** Whether a solid holds a point of its own frame. */
function holds(
  shape: IAutoMoviePrimitiveShape,
  { x, y, z }: IAutoMovieVector3,
): boolean {
  switch (shape.type) {
    case "box":
      return (
        Math.abs(x) <= shape.width / 2 &&
        Math.abs(y) <= shape.height / 2 &&
        Math.abs(z) <= shape.depth / 2
      );
    case "cylinder":
      return Math.hypot(x, z) <= shape.radius && Math.abs(y) <= shape.height / 2;
    case "capsule":
      return (
        Math.hypot(x, Math.max(0, Math.abs(y) - shape.height / 2), z) <=
        shape.radius
      );
    case "sphere":
      return Math.hypot(x, y, z) <= shape.radius;
    default:
      return false;
  }
}

/** Whether the solid enters the circle of a radius about the origin. */
function enters(
  shape: IAutoMoviePrimitiveShape,
  frame: IAutoMovieRigidTransform,
  radius: number,
): boolean {
  const read: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareLocalPoint(frame);
  for (let i: number = 0; i < 7200; ++i) {
    const angle: number = (Math.PI * i) / 3600;
    for (const share of [1, 0.95])
      if (
        holds(
          shape,
          read({
            x: share * radius * Math.cos(angle),
            y: 0,
            z: share * radius * Math.sin(angle),
          }),
        )
      )
        return true;
  }
  return false;
}

describe("clearModelSolid", () => {
  it("gives the radius at which a growing circle first meets the solid", () => {
    const shapes: Parameters<typeof createModelPrimitive>[0][] = [
      { type: "box", width: 0.6, height: 1, depth: 0.4 },
      { type: "cylinder", radius: 0.3, height: 0.8 },
      { type: "cylinder", radius: 0.1, height: 4 },
      { type: "capsule", radius: 0.2, height: 1 },
      { type: "sphere", radius: 0.4 },
    ];
    const turns: IAutoMovieRigidTransform["rotation"][] = [
      LEVEL,
      normalize({ x: 1, y: 0, z: 0, w: 1 }),
      normalize({ x: 0.3, y: -0.5, z: 0.7, w: 0.4 }),
      normalize({ x: -0.1, y: 0.8, z: 0.05, w: 0.6 }),
      normalize({ x: 0.6, y: 0.1, z: 0.2, w: 0.5 }),
    ];
    let met: number = 0;
    for (const shape of shapes)
      for (const rotation of turns)
        for (const y of [0, 0.15, -0.28]) {
          const frame: IAutoMovieRigidTransform = {
            position: { x: 2.2, y, z: -1.4 },
            rotation,
          };
          const reach: number | null = clearModelSolid(
            createModelPrimitive(shape),
            frame,
          );
          const label: string = JSON.stringify([shape, frame]);
          if (reach === null) {
            for (const radius of [1.8, 2.2, 2.6, 3])
              assert.ok(!enters(shape, frame, radius), label);
            continue;
          }
          ++met;
          assert.ok(!enters(shape, frame, reach * (1 - 1e-6)), label);
          assert.ok(enters(shape, frame, reach * 1.005), label);
        }
    assert.ok(met > 50);
  });

  it("measures a bar that lies in the plane, at any height within it", () => {
    for (const tilt of [0, 1e-17, 1e-12])
      for (const y of [0, 0.03]) {
        const reach: number | null = clearModelSolid(
          createModelPrimitive({ type: "cylinder", radius: 0.05, height: 2 }),
          {
            position: { x: 0.5, y, z: 0 },
            rotation: normalize({ x: 1 + tilt, y: 0, z: 0, w: 1 }),
          },
        );
        assert.ok(
          nclose(reach!, 0.5 - Math.sqrt(0.05 ** 2 - y ** 2), 1e-9),
          JSON.stringify([tilt, y, reach]),
        );
      }
  });

  it("is 0 where the solid covers the origin", () => {
    const solid = createModelPrimitive({
      type: "cylinder",
      radius: 1,
      height: 1,
    });
    const frame: IAutoMovieRigidTransform = {
      position: { x: 0.5, y: 0.2, z: 0 },
      rotation: LEVEL,
    };
    assert.equal(clearModelSolid(solid, frame), 0);
  });

  it("cuts a cell between its corners", () => {
    const wedge = createModelCell([
      { x: 1, y: -1, z: 0 },
      { x: 3, y: 1, z: 0 },
      { x: 4, y: -1, z: 0 },
      { x: 3, y: 0, z: 1 },
    ]);
    const reach: number | null = clearModelSolid(wedge, {
      position: { x: 0, y: 0, z: 0 },
      rotation: LEVEL,
    });
    assert.ok(nclose(reach!, 2, 1e-12));
  });
});
