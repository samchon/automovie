import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTessellation } from "@automovie/interface";

import { cylinder } from "./cylinder";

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

describe("cylinder", (): void => {
  test("closes a four-segment prism with two capped ends", (): void => {
    const mesh: IAutoMovieTessellation = cylinder(1, 1, 2, 4);
    // Ten side vertices on five seam-inclusive directions, then a centre and five rim vertices per cap.
    assert.equal(mesh.positions.length, 22 * 3);
    assert.equal(mesh.indices.length, 24 + 12 + 12);
    // A square of diagonal 2 has area 2; its prism of height 2 holds 4.
    assert.ok(Math.abs(signedVolume(mesh) - 4) < 1e-12, `volume ${signedVolume(mesh)}`);
    // Equal radii give horizontal unit side normals.
    assert.deepEqual(mesh.normals.slice(0, 6), [1, 0, 0, 1, 0, 0]);
    assert.deepEqual(mesh.normals.slice(30, 33), [0, 1, 0]);
    assert.deepEqual(mesh.normals.slice(48, 51), [0, -1, 0]);
  });

  test("leaves the apex end of a cone open and tilts the side normal along the slant", (): void => {
    const mesh: IAutoMovieTessellation = cylinder(1, 0, 2, 4);
    assert.equal(mesh.positions.length, 16 * 3);
    assert.equal(mesh.indices.length, 12 + 12);
    assert.deepEqual(mesh.indices.slice(0, 6), [0, 2, 1, 2, 4, 3]);
    const inverted: IAutoMovieTessellation = cylinder(0, 1, 2, 4);
    assert.equal(inverted.indices.length, 12 + 12);
    assert.deepEqual(inverted.indices.slice(0, 6), [2, 3, 1, 4, 5, 3]);
    assert.ok(Math.abs(signedVolume(inverted) - 4 / 3) < 1e-12);
    // A square pyramid of base 2 and height 2 holds 4 / 3.
    assert.ok(Math.abs(signedVolume(mesh) - 4 / 3) < 1e-12, `volume ${signedVolume(mesh)}`);
    // The profile (1, +1) -> (0, -1) has the outward perpendicular (2, -1) / sqrt(5).
    assert.ok(Math.abs(mesh.normals[0]! - 2 / Math.sqrt(5)) < 1e-15);
    assert.ok(Math.abs(mesh.normals[1]! + 1 / Math.sqrt(5)) < 1e-15);
    assert.deepEqual(mesh.positions.slice(3, 6), [0, -1, 0]);
  });
});
