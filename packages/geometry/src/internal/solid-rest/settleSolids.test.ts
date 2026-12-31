import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieGeometryRest } from "../../space/AutoMovieGeometryRest";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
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

test("a prism whose corners come ever nearer to its centre tips over most of them, in fewer than four turns for each", (): void => {
  // Each attitude takes the outline of its support once, which drops the corners that share a place.
  const outlines = vi.spyOn(Array.prototype, "filter");
  try {
    for (const n of [32, 64]) {
      const step: number = (2 * Math.PI) / n;
      // The foot of the centre on an edge lies beyond its nearer corner, so the prism cannot rest on it.
      const nearer: number = Math.cos(step) ** 2;
      const points: IAutoMovieVector3[] = [-0.5, 0.5].flatMap((z) => Array.from({ length: n }, (_, k) =>
        vector(nearer ** k * Math.sin(k * step), -(nearer ** k) * Math.cos(k * step), z)));
      outlines.mockClear();
      const result = settleSolids({
        solids: [{
          id: "snail", kind: "hull", material: "wood", points,
          transform: { position: vector(), rotation: { x: 0, y: 0, z: 0, w: 1 } },
        }],
        centerOfMass: vector(),
        // The greatest corner stands on the ground, and the centre leans toward the second one.
        rotation: prepareAxisAngle(vector(0, 0, 1))(-1),
      });
      const count: number = outlines.mock.calls.length - 1;
      assert.ok(result.success);
      assert.deepEqual(result.warnings ?? [], []);
      assert.ok(count >= n / 2, `${count}`);
      assert.ok(count < 4 * points.length, `${count}`);
      const { pose, contacts } = result.value;
      const heights: readonly number[] = points.map((point) => pose.position.y + rotateVector(pose.rotation, point).y);
      assert.ok(Math.abs(Math.min(...heights)) < 1e-9);
      // It rests on one side of the outline, with its centre above that side.
      assert.equal(contacts.length, 4);
      const across: readonly number[] = contacts.map(({ x }) => x);
      assert.ok(Math.min(...across) < pose.position.x && pose.position.x < Math.max(...across));
    }
  } finally {
    outlines.mockRestore();
  }
});

test("a ball whose mass lies off its middle rolls over a bump and comes back to rest on the ball", (): void => {
  /** A place in the plane of the roll, by its angle from the point that touches first. */
  const at = (distance: number, degrees: number): IAutoMovieVector3 =>
    vector(distance * Math.sin((degrees * Math.PI) / 180), -distance * Math.cos((degrees * Math.PI) / 180));
  const ball = (id: string, radius: number, position: IAutoMovieVector3): IAutoMoviePhysicalShape => ({
    id, kind: "sphere", material: "wood", radius, transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const centerOfMass: IAutoMovieVector3 = at(0.8, 150);
  // The bump stands 50 mm out of the ball, where the centre still sinks on its way over it.
  const [round, bump] = [ball("round", 1, vector()), ball("bump", 0.2, at(0.85, 60))];
  const outlines = vi.spyOn(Array.prototype, "filter");
  try {
    for (const [solids, turns] of [[[round], 1], [[round, bump], 3]] as const) {
      outlines.mockClear();
      const result = settleSolids({ solids, centerOfMass });
      const count: number = outlines.mock.calls.length - 1;
      assert.ok(result.success);
      assert.deepEqual(result.warnings ?? [], []);
      assert.equal(count, turns);
      // The centre ends right under the middle of the ball, which stands its radius high.
      const { pose, contacts } = result.value;
      const { x, y, z } = rotateVector(pose.rotation, centerOfMass);
      assert.ok(Math.hypot(x, y + 0.8, z) < 1e-9);
      assert.ok(Math.abs(pose.position.y - 1) < 1e-9);
      assert.equal(contacts.length, 1);
    }
  } finally {
    outlines.mockRestore();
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
