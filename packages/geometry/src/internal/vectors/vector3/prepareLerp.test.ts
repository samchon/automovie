import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareLerp } from "./prepareLerp";

describe("prepareLerp", (): void => {
  test("snapshots endpoints with six reads, preserves exact endpoints, and avoids wide-span overflow", (): void => {
    let reads: number = 0;
    const tracked = (x: number, y: number, z: number): IAutoMovieVector3 => ({
      get x(): number {
        ++reads;
        return x;
      },
      get y(): number {
        ++reads;
        return y;
      },
      get z(): number {
        ++reads;
        return z;
      },
    });
    const big: number = 1_152_921_504_606_846_976; // 2^60
    const lerpBig = prepareLerp(tracked(big, 0, 0), tracked(1, 2, 3));
    assert.equal(reads, 6);
    assert.deepEqual(lerpBig(0), { x: big, y: 0, z: 0 });
    assert.deepEqual(lerpBig(1), { x: 1, y: 2, z: 3 });
    assert.equal(reads, 6);

    const wide = prepareLerp(
      { x: -Number.MAX_VALUE, y: 0, z: 0 },
      { x: Number.MAX_VALUE, y: 0, z: 0 },
    );
    assert.deepEqual(wide(0), { x: -Number.MAX_VALUE, y: 0, z: 0 });
    assert.deepEqual(wide(0.5), { x: 0, y: 0, z: 0 });
    assert.deepEqual(wide(1), { x: Number.MAX_VALUE, y: 0, z: 0 });

    // Extrapolating -MAX to 0 at 1.5 yields exact MAX / 2 without intermediate dx * 1.5 overflow.
    const extrap = prepareLerp(
      { x: -Number.MAX_VALUE, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
    );
    assert.deepEqual(extrap(1.5), { x: Number.MAX_VALUE / 2, y: 0, z: 0 });
  });
});
