import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readRotatedVector } from "./readRotatedVector";

const collect = (x: number, y: number, z: number, context: string) => ({ x, y, z, context });

describe("readRotatedVector", () => {
  const quarterZ = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

  test("rotates +X onto +Y by a quarter turn about +Z", () => {
    const v = readRotatedVector(quarterZ, { x: 1, y: 0, z: 0 }, collect, "c");
    assert.ok(Math.abs(v.x) <= 1e-15, `${v.x}`);
    assert.ok(Math.abs(v.y - 1) <= 1e-15, `${v.y}`);
    assert.equal(v.z, 0);
    assert.equal(v.context, "c");
  });

  test("keeps a vector under the identity", () => {
    assert.deepEqual(readRotatedVector({ x: 0, y: 0, z: 0, w: 1 }, { x: 3, y: -4, z: 5 }, collect, "c"), {
      x: 3,
      y: -4,
      z: 5,
      context: "c",
    });
  });

  test("recovers components whose direct terms overflow", () => {
    const length: number = 0.9 * Number.MAX_VALUE;
    const v = readRotatedVector(quarterZ, { x: length, y: 0, z: 0 }, collect, "c");
    assert.ok(Math.abs(v.x) <= 1e-15 * length, `${v.x}`);
    assert.ok(Math.abs(v.y / length - 1) <= 1e-15, `${v.y}`);
    assert.ok(Math.abs(v.z) <= 1e-15 * length, `${v.z}`);
  });

  test("visits once after recovery even when the destination aliases the input", () => {
    const v = { x: Number.MAX_VALUE, y: 0, z: Number.MIN_VALUE };
    let calls = 0;
    const turned = readRotatedVector({ ...quarterZ, z: 1, w: 0 }, v, (x, y, z, out) => {
      ++calls;
      out.x = x;
      out.y = y;
      out.z = z;
      return out;
    }, v);
    assert.equal(calls, 1);
    assert.equal(turned, v);
    assert.deepEqual(v, { x: -Number.MAX_VALUE, y: 0, z: Number.MIN_VALUE });
  });

  test("keeps the direct result when recovery declines", () => {
    // A component above one is not a unit rotation, so recovery declines.
    const v = readRotatedVector({ x: 0, y: 0, z: 2, w: 0 }, { x: Number.MAX_VALUE, y: 0, z: 0 }, collect, "c");
    assert.equal(v.x, -Infinity);
  });
});
