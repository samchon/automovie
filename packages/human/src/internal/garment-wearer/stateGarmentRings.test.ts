import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentWearer, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stateGarmentRings } from "./stateGarmentRings";

const FRONT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/** Upright closed prisms of eight sides, each about its own place. */
function prisms(
  parts: readonly { z: number; radius: number; low: number; high: number }[],
): Pick<IAutoMovieGarmentWearer, "positions" | "indices"> {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const { z, radius, low, high } of parts) {
    const base: number = positions.length / 3;
    for (const y of [low, high])
      for (let i: number = 0; i < 8; ++i)
        positions.push(radius * AutoMovieGeometryMath.cos(i * Math.PI / 4), y, z + radius * AutoMovieGeometryMath.sin(i * Math.PI / 4));
    for (let i: number = 0; i < 8; ++i) {
      const next: number = (i + 1) % 8;
      indices.push(base + i, base + i + 8, base + next, base + next, base + i + 8, base + next + 8);
    }
  }
  return { positions, indices };
}

const body: IAutoMovieGarmentWearer = {
  ...prisms([
    { z: 0, radius: 0.15, low: 0.8, high: 1.45 },
    { z: -0.09, radius: 0.07, low: 0, high: 0.8 },
    { z: -0.25, radius: 0.04, low: 0.7, high: 1.4 },
  ]),
  joints: {
    leftUpperLeg: { x: 0, y: 0.9, z: -0.09 }, rightUpperLeg: { x: 0, y: 0.9, z: 0.09 },
    leftLowerLeg: { x: 0, y: 0.45, z: -0.09 }, leftFoot: { x: 0, y: 0.05, z: -0.09 },
    spine: { x: 0, y: 1, z: 0 }, chest: { x: 0, y: 1.2, z: 0 }, neck: { x: 0, y: 1.45, z: 0 },
    leftUpperArm: { x: 0, y: 1.38, z: -0.25 }, leftLowerArm: { x: 0, y: 1.1, z: -0.25 },
    leftHand: { x: 0, y: 0.8, z: -0.25 },
  },
};

test("each part states its own tape and the line of its joints", (): void => {
  const rings = stateGarmentRings(body, () => FRONT, () => "trunk");
  assert.deepEqual(Object.keys(rings).sort(), ["leftArm", "leftLeg", "trunk"]);
  for (const [name, z, y, radius] of [
    ["trunk", 0, 0.95, 0.15], ["leftLeg", -0.09, 0.25, 0.07], ["leftArm", -0.25, 1.24, 0.04],
  ] as const) {
    const { points, front } = rings[name]!;
    assert.equal(points.length, 8, name);
    assert.deepEqual(front, FRONT);
    for (const point of points) {
      assert.ok(Math.abs(point.y - y) < 1e-12, `${name} level ${point.y}`);
      assert.ok(Math.abs(AutoMovieGeometryMath.hypot(point.x, point.z - z) - radius) < 1e-9, name);
    }
  }
  assert.deepEqual(rings.leftLeg!.line.map(({ y }) => y), [0.05, 0.45, 0.9]);
  assert.deepEqual(rings.leftArm!.line.map(({ y }) => y), [1.38, 1.1, 0.8]);
});

test("a hand and each finger with its joints state a part that looks where the palm does", (): void => {
  // Both hands hang with the thumb ahead, so the palms look at the trunk.
  for (const [side, inward] of [["left", 1], ["right", -1]] as const) {
    const rings = stateGarmentRings({
      ...prisms([
        { z: 0, radius: 0.04, low: 0.7, high: 0.8 },
        { z: 0.2, radius: 0.008, low: 0.61, high: 0.7 },
      ]),
      joints: {
        [`${side}Hand`]: { x: 0, y: 0.8, z: 0 },
        [`${side}IndexProximal`]: { x: 0, y: 0.7, z: 0.2 },
        [`${side}IndexIntermediate`]: { x: 0, y: 0.66, z: 0.2 },
        [`${side}IndexDistal`]: { x: 0, y: 0.64, z: 0.2 },
        [`${side}MiddleProximal`]: { x: 0, y: 0.7, z: 0 },
        [`${side}LittleProximal`]: { x: -0.04, y: 0.7, z: 0.2 },
      },
    }, () => FRONT, () => "arm.left");
    assert.deepEqual(Object.keys(rings).sort(), [`${side}Hand`, `${side}Index`]);
    const { points, line, front } = rings[`${side}Index`]!;
    assert.ok(Math.abs(front.z - inward) < 1e-12 && Math.abs(front.x) < 1e-12, JSON.stringify(front));
    for (const [i, y] of [0.7, 0.66, 0.64, 0.62].entries()) assert.ok(Math.abs(line[i]!.y - y) < 1e-12);
    for (const { x, y, z } of points) {
      assert.ok(Math.abs(y - 0.68) < 1e-12);
      assert.ok(Math.abs(AutoMovieGeometryMath.hypot(x, z - 0.2) - 0.008) < 1e-9);
    }
  }
});

test("the tape through the head follows its skull when an arm rises higher", (): void => {
  const joints = { neck: { x: 0, y: 1.45, z: 0 }, head: { x: 0, y: 1.6, z: 0 } };
  const head = { z: 0, radius: 0.09, low: 1.45, high: 1.8 };
  const arm = { z: 0.35, radius: 0.035, low: 1.4, high: 2.1 };
  const alone = stateGarmentRings({ ...prisms([head]), joints }, () => FRONT, () => "head.mass");
  const raised = stateGarmentRings({ ...prisms([head, arm]), joints }, () => FRONT,
    (row: number): string => row < 16 ? "head.mass" : "arm.right");
  assert.ok(alone.head!.points.every(({ y, z }) => Math.abs(y - 1.7) < 1e-12 && Math.abs(z) <= head.radius));
  assert.deepEqual(raised.head, alone.head);
  assert.equal(stateGarmentRings({ ...prisms([arm]), joints }, () => FRONT, () => "arm.right").head, undefined);
});

test("a wearer without joints has no part to name", (): void => {
  assert.deepEqual(stateGarmentRings({ ...body, joints: {} }, () => FRONT, () => assert.fail()), {});
});
