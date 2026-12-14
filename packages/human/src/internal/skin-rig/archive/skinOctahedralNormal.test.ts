import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { skinOctahedralNormalDecode } from "./skinOctahedralNormalDecode";
import { skinOctahedralNormalEncode } from "./skinOctahedralNormalEncode";

describe("octahedral I16 normals", (): void => {
  test("round-trips unit vectors across all octants and poles within 2e-4 rad", (): void => {
    const samples: readonly [number, number, number][] = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
      [1, 1, 1],
      [-1, 1, 1],
      [1, -1, 1],
      [-1, -1, 1],
      [1, 1, -1],
      [-1, 1, -1],
      [1, -1, -1],
      [-1, -1, -1],
      [0.37, -0.81, -0.45],
      [-0.9999, 0, -0.014],
      [0, -0.9999, -0.014],
    ];
    for (const [rx, ry, rz] of samples) {
      const length: number = Math.hypot(rx, ry, rz);
      const x: number = rx / length;
      const y: number = ry / length;
      const z: number = rz / length;
      const [qx, qy]: [number, number] = skinOctahedralNormalEncode(x, y, z);
      assert.ok(qx >= -32767 && qx <= 32767);
      assert.ok(qy >= -32767 && qy <= 32767);
      const [dx, dy, dz]: [number, number, number] = skinOctahedralNormalDecode(
        qx,
        qy,
      );
      const dot: number = Math.max(-1, Math.min(1, x * dx + y * dy + z * dz));
      assert.ok(
        Math.acos(dot) < 2e-4,
        `angular error ${Math.acos(dot)} for [${x}, ${y}, ${z}]`,
      );
      // Re-encoding a decoded normal must return the exact same integer pair.
      assert.deepEqual(skinOctahedralNormalEncode(dx, dy, dz), [qx, qy]);
    }
  });

  test("canonicalizes folded lower-hemisphere seam coordinates to an exact bijection", (): void => {
    const seamPairs: readonly [number, number][] = [
      [-32767, 1],
      [32767, 1],
      [1, -32767],
      [1, 32767],
      [-32767, 0],
      [0, -32767],
      [-16384, -16384],
      [16384, -16384],
    ];
    for (const [qx, qy] of seamPairs) {
      const [dx, dy, dz]: [number, number, number] = skinOctahedralNormalDecode(
        qx,
        qy,
      );
      const [rx, ry]: [number, number] = skinOctahedralNormalEncode(dx, dy, dz);
      assert.deepEqual([rx, ry], [qx, qy]);
      assert.deepEqual(skinOctahedralNormalDecode(rx, ry), [dx, dy, dz]);
    }
  });
});
