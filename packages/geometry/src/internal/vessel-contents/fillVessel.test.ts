import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fillVessel } from "./fillVessel";

describe("fillVessel.surfaces", (): void => {
  const positions: readonly number[] = [
    // Tapered frustum-like multi-slab prism: bottom square at y=0 ([-1,1]^2), mid octagon-like at y=1, top at y=2
    -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1,
    -2, 1, -2, 2, 1, -2, 2, 1, 2, -2, 1, 2,
    -0.5, 2, -0.5, 0.5, 2, -0.5, 0.5, 2, 0.5, -0.5, 2, 0.5,
  ];
  const indices: readonly number[] = [
    // Bottom (y=0, outward -Y)
    0, 1, 2, 0, 2, 3,
    // Lower sides (0..3 -> 4..7)
    0, 4, 5, 0, 5, 1,
    1, 5, 6, 1, 6, 2,
    2, 6, 7, 2, 7, 3,
    3, 7, 4, 3, 4, 0,
    // Upper sides (4..7 -> 8..11)
    4, 8, 9, 4, 9, 5,
    5, 9, 10, 5, 10, 6,
    6, 10, 11, 6, 11, 7,
    7, 11, 8, 7, 8, 4,
    // Top (y=2, outward +Y)
    8, 11, 10, 8, 10, 9,
  ];

  test("matches single-query surface bit-for-bit across shares, tilts, repose angles and interleaved readers", (): void => {
    const room = fillVessel({ positions, indices });
    const standsA: { readonly up: IAutoMovieVector3; readonly repose?: number } = {
      up: { x: 0, y: 1, z: 0 },
    };
    const standsB: { readonly up: IAutoMovieVector3; readonly repose?: number } = {
      up: { x: Math.sin(0.6), y: Math.cos(0.6), z: 0 },
      repose: 15,
    };
    const readerA = room.surfaces(standsA);
    const readerB = room.surfaces(standsB);
    const shares: readonly number[] = [0, 0.05, 0.125, 0.25, 0.5, 0.75, 0.875, 0.99, 1, 0.375];

    for (const share of shares) {
      const gotA = readerA(share);
      const refA = room.surface({ ...standsA, share });
      assert.ok(Object.is(gotA.height, refA.height), `A height mismatch at share ${share}`);
      assert.deepEqual(gotA.normal, refA.normal);

      const gotB = readerB(share);
      const refB = room.surface({ ...standsB, share });
      assert.ok(Object.is(gotB.height, refB.height), `B height mismatch at share ${share}`);
      assert.deepEqual(gotB.normal, refB.normal);
    }
  });
});
