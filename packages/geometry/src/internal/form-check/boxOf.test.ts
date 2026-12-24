import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";
import { boxOf } from "./boxOf";

function signedVolume(mesh: IAutoMovieMesh): number {
  let six: number = 0;
  const p = (i: number): number[] => Array.from(mesh.positions.slice(3 * i, 3 * i + 3));
  const indices: ArrayLike<number> = mesh.indices!;
  for (let t: number = 0; t < indices.length; t += 3) {
    const [a, b, c] = [p(indices[t]!), p(indices[t + 1]!), p(indices[t + 2]!)];
    six += a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
  }
  return six / 6;
}

describe("boxOf", () => {
  test("bounds the points with an outward closed box of twelve triangles", () => {
    const mesh: IAutoMovieMesh = boxOf([{ x: 1, y: -1, z: 0 }, { x: -1, y: 2, z: 0.5 }, { x: 0, y: 0, z: 3 }]);
    assert.equal(mesh.indices!.length, 36);
    const xs: number[] = Array.from(mesh.positions).filter((_, i: number) => i % 3 === 0);
    assert.deepEqual([Math.min(...xs), Math.max(...xs)], [-1, 1]);
    // Outward winding gives the positive volume 2 * 3 * 3 by the divergence theorem.
    assert.equal(signedVolume(mesh), 18);
  });
});
