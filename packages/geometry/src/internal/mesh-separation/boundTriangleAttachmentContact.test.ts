import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { boundTriangleAttachmentContact } from "./boundTriangleAttachmentContact";

/** The unit triangle of the ground plane, z = 0, facing up. */
const GROUND: IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }];

describe("boundTriangleAttachmentContact", () => {
  test("bounds how far from a sunken root the fan still reaches its support", () => {
    // The root lies 0.1 m under the ground, the corners 0.3 and 0.5 m over it.
    const root: IAutoMovieVector3 = { x: 0.25, y: 0.25, z: -0.1 };
    const fan: IAutoMovieVector3[] = [root, { x: 0.25, y: 0.25, z: 0.3 }, { x: 0.35, y: 0.25, z: 0.5 }];
    const bound = boundTriangleAttachmentContact(fan, GROUND);
    assert.equal(bound.proved, true);
    assert.ok(Math.abs(bound.rootDeficit - 0.1) <= 1e-14 && Math.abs(bound.cornerGap - 0.3) <= 1e-14);
    // 0.1 of the 0.4 m to the lower corner, taken of the longer side, 0.1 + 0.6 m by its coordinates.
    assert.ok(Math.abs(bound.cap - 0.175) <= 1e-14);
    for (let i: number = 0; i <= 20; ++i)
      for (let j: number = 0; i + j <= 20; ++j) {
        const [dx, dy, dz] = (["x", "y", "z"] as const).map((axis): number =>
          ((fan[1]![axis] - root[axis]) * i + (fan[2]![axis] - root[axis]) * j) / 20) as [number, number, number];
        if (root.z + dz <= 0) assert.ok(Math.hypot(dx, dy, dz) <= bound.cap);
      }
  });

  test("bounds the contact of a root on its support by nothing, and proves none for a corner that does not clear it", () => {
    const root: IAutoMovieVector3 = { x: 0.25, y: 0.25, z: 0 };
    const up: IAutoMovieVector3 = { x: 0.25, y: 0.35, z: 0.2 };
    const seated = boundTriangleAttachmentContact([root, up, { ...up, x: 0.35 }], GROUND);
    assert.equal(seated.proved, true);
    assert.ok(seated.cap <= 1e-14);
    const level = boundTriangleAttachmentContact([root, up, { ...up, z: 0 }], GROUND);
    assert.equal(level.proved, false);
  });

  test("refuses an incomplete fan or support and a support whose differences overflow", () => {
    const seat: IAutoMovieVector3 = { x: 0.375, y: 0.375, z: 0.25 };
    const fan: IAutoMovieVector3[] = [seat, { ...seat, z: 0.26 }, { ...seat, x: 0.385, z: 0.26 }];
    const support: IAutoMovieVector3[] = [
      { x: 0.1, y: 0.2, z: 0.7 },
      { x: 0.6, y: 0.3, z: 0.1 },
      { x: 0.2, y: 0.7, z: 0.1 },
    ];
    assert.throws(() => boundTriangleAttachmentContact(fan.slice(1), support), /complete fan/);
    assert.throws(() => boundTriangleAttachmentContact(fan, support.slice(1)), /complete fan/);
    const M: number = Number.MAX_VALUE;
    assert.throws(
      () => boundTriangleAttachmentContact(fan, [{ x: -M, y: 0, z: 0 }, { x: M, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }]),
      /differences/,
    );
  });
});
