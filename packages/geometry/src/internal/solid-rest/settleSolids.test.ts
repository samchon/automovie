import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { settleSolids } from "./settleSolids";

const vector = (x: number = 0, y: number = 0, z: number = 0): IAutoMovieVector3 => ({ x, y, z });

test("reports a range finding when solid offsets or bounding reach overflow binary64", (): void => {
  const far: IAutoMoviePhysicalShape = {
    id: "far",
    kind: "sphere",
    material: "wood",
    radius: 1,
    transform: { position: vector(1e308, 0, 0), rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const offsetOverflow = settleSolids({
    solids: [far],
    centerOfMass: vector(-1e308, 0, 0),
  });
  assert.equal(offsetOverflow.success, false);
  assert.equal(offsetOverflow.value, null);
  assert.equal(offsetOverflow.errors[0]!.kind, "range");

  const cornerOverflow = settleSolids({
    solids: [
      {
        ...far,
        radius: 1e308,
        transform: { position: vector(1e308, 1e308, 0), rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    ],
    centerOfMass: vector(),
  });
  assert.equal(cornerOverflow.success, false);
  assert.equal(cornerOverflow.value, null);
  assert.equal(cornerOverflow.errors[0]!.kind, "range");
});

test("normalizes an extreme finite starting quaternion without overflow", (): void => {
  const result = settleSolids({
    solids: [
      {
        id: "block",
        kind: "box",
        material: "wood",
        halfExtents: vector(1, 0.5, 2),
        transform: { position: vector(), rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    ],
    centerOfMass: vector(),
    rotation: { x: 0, y: 0, z: 0, w: 1e200 },
  });
  assert.equal(result.success, true);
  assert.ok(Math.abs(result.value.pose.position.y - 0.5) <= 1e-11);
});
