import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTessellation } from "@automovie/interface";

import { sphere } from "./sphere";

// Six times the signed volume; positive when every triangle winds counter-clockwise from outside.
function signedVolume(mesh: IAutoMovieTessellation): number {
  const p = (i: number): number[] => mesh.positions.slice(3 * i, 3 * i + 3);
  let six: number = 0;
  for (let t: number = 0; t < mesh.indices.length; t += 3) {
    const [a, b, c] = [p(mesh.indices[t]!), p(mesh.indices[t + 1]!), p(mesh.indices[t + 2]!)];
    six += a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
  }
  return six / 6;
}

describe("sphere", (): void => {
  test("winds a two-ring four-segment sphere into an outward octahedron", (): void => {
    const mesh: IAutoMovieTessellation = sphere(1, 4, 2);
    assert.equal(mesh.positions.length, 3 * 5 * 3);
    assert.equal(mesh.indices.length, 2 * 4 * 3);
    assert.deepEqual(mesh.indices.slice(0, 3), [1, 6, 5]);
    assert.deepEqual(mesh.indices.slice(-3), [8, 9, 13]);
    // The unit octahedron holds 4 / 3.
    assert.ok(Math.abs(signedVolume(mesh) - 4 / 3) < 1e-12, `volume ${signedVolume(mesh)}`);
    assert.deepEqual(mesh.positions.slice(0, 3), [0, 1, 0]);
    // A unit sphere's normals are its positions.
    assert.deepEqual(mesh.normals, mesh.positions);
  });

  test("splits the equator by the body height for a capsule", (): void => {
    const mesh: IAutoMovieTessellation = sphere(1, 4, 2, 2);
    assert.equal(mesh.positions.length, 4 * 5 * 3);
    assert.equal(mesh.indices.length, 2 * 4 * 3 + 4 * 6);
    // Two half octahedra hold 4 / 3, and the square body of area 2 and height 2 holds 4.
    assert.ok(Math.abs(signedVolume(mesh) - 16 / 3) < 1e-12, `volume ${signedVolume(mesh)}`);
    // Row 1 is the equator raised by 1, row 2 the same equator lowered by 1, row 3 the pole at -2.
    const near = (at: number, expected: number[]): void =>
      assert.ok(
        expected.every((value: number, axis: number): boolean => Math.abs(mesh.positions[at + axis]! - value) < 1e-15),
        `vertex ${at / 3}: ${mesh.positions.slice(at, at + 3)}`,
      );
    near(15, [1, 1, 0]);
    near(30, [1, -1, 0]);
    near(45, [0, -2, 0]);
  });
});
