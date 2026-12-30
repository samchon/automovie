import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryRest } from "../../space/AutoMovieGeometryRest";
import { prepareAxisAngle } from "../rotation/quaternion";
import { settleSolids } from "./settleSolids";

const vector = (x: number = 0, y: number = 0, z: number = 0): IAutoMovieVector3 => ({ x, y, z });

test("a tipped box lands on its wide face at either extreme of scale", () => {
  const initial = prepareAxisAngle(vector(0, 0, 1))(30);
  for (const extent of [1e-200, 1, 1e200]) {
    let reads: number = 0;
    const result = AutoMovieGeometryRest.settle({
      solids: [{
        id: "box", kind: "box", material: "wood",
        halfExtents: vector(extent, extent / 2, extent * 2),
        transform: { position: vector(), rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
      centerOfMass: vector(),
      rotation: { ...initial, get w() { ++reads; return initial.w; } },
    });
    assert.ok(result.success);
    assert.deepEqual(result.warnings ?? [], []);
    assert.equal(result.value.contacts.length, 4);
    assert.ok(Math.abs(result.value.pose.position.y / extent - 0.5) < 1e-11);
    assert.ok(reads <= 4);
  }
});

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
  assert.ok(!offsetOverflow.success);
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
  assert.ok(!cornerOverflow.success);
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
  assert.ok(result.success);
  assert.ok(Math.abs(result.value.pose.position.y - 0.5) <= 1e-11);
});
