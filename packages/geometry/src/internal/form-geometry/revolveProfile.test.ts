import type { IAutoMovieProfilePoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { revolveProfile } from "./revolveProfile";

const profile: IAutoMovieProfilePoint[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 1, y: 2 },
  { x: 0, y: 3 },
];
const budget = { vertices: 12, indices: 48 };

describe("revolveProfile", () => {
  test("joins two pole fans to a profile-major band with a smooth metric seam", () => {
    const built = revolveProfile({ profile, segments: 4 }, budget);
    assert.ok(built.success);
    const { positions, normals, uvs, indices } = built.value;
    assert.deepEqual(positions, [
      0, -1, 0,
      1, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, -1, 1, 0, 0,
      1, 2, 0, 0, 2, 1, -1, 2, 0, 0, 2, -1, 1, 2, 0,
      0, 3, 0,
    ]);
    assert.deepEqual(indices, [
      0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5,
      1, 6, 7, 1, 7, 2, 2, 7, 8, 2, 8, 3,
      3, 8, 9, 3, 9, 4, 4, 9, 10, 4, 10, 5,
      6, 11, 7, 7, 11, 8, 8, 11, 9, 9, 11, 10,
    ]);
    assert.ok(normals && uvs);
    assert.equal(normals[1], -1);
    assert.equal(normals[34], 1);
    for (const base of [1, 6]) {
      const end: number = base + 4;
      assert.deepEqual(normals.slice(3 * base, 3 * base + 3), normals.slice(3 * end, 3 * end + 3));
      assert.equal(uvs[2 * base], 2 * Math.PI);
      assert.equal(uvs[2 * end], 0);
      assert.equal(uvs[2 * base + 1], Math.SQRT2 + (base === 1 ? 0 : 2));
      assert.equal(uvs[2 * end + 1], uvs[2 * base + 1]);
    }
  });

  test("leaves off-axis rims open and respects reversed winding", () => {
    const built = revolveProfile({ profile: profile.slice(1, 3).reverse(), segments: 4 }, budget);
    assert.ok(built.success);
    assert.equal(built.value.positions.length, 30);
    assert.equal(built.value.indices!.length, 24);
    assert.ok(built.value.normals![0]! < 0);
  });

  test("stops after one profile scan if either packed buffer cannot fit", () => {
    let reads: number = 0;
    const counted = profile.slice();
    // The terminal point has no successor to read it as the previous row.
    Object.defineProperty(counted, 3, {
      get(): IAutoMovieProfilePoint {
        ++reads;
        return profile[3]!;
      },
    });
    for (const field of ["vertices", "indices"] as const) {
      reads = 0;
      const refused = revolveProfile({ profile: counted, segments: 4 }, { ...budget, [field]: budget[field] - 1 });
      assert.ok(!refused.success);
      assert.equal(refused.errors[0]!.path, "$input." + field);
      assert.equal(reads, 1);
    }
    reads = 0;
    const built = revolveProfile({ profile: counted, segments: 4 }, budget);
    assert.ok(built.success);
    assert.equal(reads, 2);
    assert.equal(built.value.indices!.length, budget.indices);
  });

  test("rejects invalid subdivisions and nonsweeping edges at the source", () => {
    for (const segments of [2, 3.5, Infinity, Number.MAX_SAFE_INTEGER]) {
      const result = revolveProfile({ profile, segments }, budget);
      assert.ok(!result.success);
      assert.equal(result.errors[0]!.path, segments === Number.MAX_SAFE_INTEGER ? "$input.vertices" : "$input.segments");
    }
    for (const points of [
      [profile[0]!],
      [profile[0]!, profile[3]!],
      [profile[1]!, profile[1]!],
      [profile[0]!, { x: -1, y: 1 }],
      [profile[0]!, { x: Infinity, y: 1 }],
      [profile[0]!, { x: 1, y: NaN }],
    ]) {
      const result = revolveProfile({ profile: points, segments: 4 }, budget);
      assert.ok(!result.success);
      assert.equal(result.errors[0]!.path, points.length === 1 ? "$input.profile" : "$input.profile[1]");
    }
  });
});
