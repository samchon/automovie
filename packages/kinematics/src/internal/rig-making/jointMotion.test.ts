import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

const jointMotion = AutoMovieGeometryRigReadingOperations.resolveJointMotion;

const side = { channel: "flexion", direction: { x: 1, y: 0, z: 0 }, unit: "deg", range: [-20, 60] } as const;
const swing = (range: readonly [number, number] | null, z: number = -1): IAutoMovieModelProducts.IAxis =>
  ({ channel: "abduction", direction: { x: 0, y: 0, z }, unit: "deg", range });
const twist = { channel: "twist", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [-30, 40] } as const;

describe("The motion of a joint", (): void => {
  test("turns about its axes from the parent outward while the middle one stays below 85 degrees", (): void => {
    const motion = jointMotion([side, swing([-84, 84]), twist]);
    assert.ok(motion.type === "axes");
    assert.deepEqual(motion.axes.map((axis) => axis.id), ["twist", "abduction", "flexion"]);
    assert.deepEqual(motion.axes.map((axis) => axis.range), [{ least: -30, most: 40 }, { least: -84, most: 84 }, { least: -20, most: 60 }]);
  });

  test("is a ball where the middle one goes further or has no end", (): void => {
    for (const range of [[-86, 10], [-10, 86], null] as const) {
      const motion = jointMotion([side, swing(range), twist]);
      assert.ok(motion.type === "ball");
      assert.deepEqual([motion.axis, motion.side], [twist.direction, side.direction]);
      assert.deepEqual(motion.twist.range, { least: -30, most: 40 });
      assert.deepEqual(motion.x.range, { least: -20, most: 60 });
    }
  });

  test("a swing whose axis points the other way has the opposite range", (): void => {
    // The twist times the side is Y times X, which is -Z.
    const along = jointMotion([side, swing([-10, 86], -1), twist]);
    const against = jointMotion([side, swing([-10, 86], 1), twist]);
    assert.ok(along.type === "ball" && against.type === "ball");
    assert.deepEqual(along.y.range, { least: -10, most: 86 });
    assert.deepEqual(against.y.range, { least: -86, most: 10 });
  });

  test("leaves out what is held at 0 and has no range without an end", (): void => {
    const held = jointMotion([side, swing([-90, 90]), { ...twist, range: [0, 0] }]);
    assert.ok(held.type === "axes");
    assert.deepEqual(held.axes.map((axis) => axis.id), ["abduction", "flexion"]);
    const free = jointMotion([{ channel: "travel", direction: { x: 1, y: 0, z: 0 }, unit: "m", range: [-Infinity, Infinity] }]);
    assert.ok(free.type === "axes");
    assert.deepEqual(free.axes, [{ id: "travel", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }]);
  });
});
