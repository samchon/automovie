import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { extrudeProfile } from "./extrudeProfile";

// Signed volume; positive when every triangle winds counter-clockwise from outside.
function signedVolume(positions: readonly number[], indices: readonly number[]): number {
  const p = (i: number): number[] => positions.slice(3 * i, 3 * i + 3);
  let six: number = 0;
  for (let t: number = 0; t < indices.length; t += 3) {
    const [a, b, c] = [p(indices[t]!), p(indices[t + 1]!), p(indices[t + 2]!)];
    six += a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
  }
  return six / 6;
}

describe("extrudeProfile", (): void => {
  test("closes a convex profile into an outward prism centred on z = 0", (): void => {
    const mesh: IAutoMovieMesh = extrudeProfile({ profile: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }], depth: 2 });
    assert.equal(mesh.positions.length, 8 * 3);
    // Two caps of two triangles and four sides of two.
    assert.equal(mesh.indices!.length, 12 + 24);
    assert.ok(Math.abs(signedVolume(mesh.positions, mesh.indices!) - 2) < 1e-12, `volume ${signedVolume(mesh.positions, mesh.indices!)}`);
    const zs: number[] = mesh.positions.filter((_: number, at: number): boolean => at % 3 === 2);
    assert.deepEqual(zs, [1, 1, 1, 1, -1, -1, -1, -1]);
  });

  test("closes the same prism from a clockwise profile", (): void => {
    const mesh: IAutoMovieMesh = extrudeProfile({ profile: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }], depth: 2 });
    assert.ok(Math.abs(signedVolume(mesh.positions, mesh.indices!) - 2) < 1e-12, `volume ${signedVolume(mesh.positions, mesh.indices!)}`);
  });

  test("refuses a non-positive depth, a concave or collinear profile", (): void => {
    const square = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
    assert.throws(() => extrudeProfile({ profile: square, depth: 0 }), /^Error: extrusion depth must be > 0$/);
    for (const depth of [NaN, Infinity])
      assert.throws(() => extrudeProfile({ profile: square, depth }), /extrusion depth/);
    assert.throws(
      () => extrudeProfile({ profile: [...square, { x: 0.5, y: 0.5 }], depth: 1 }),
      /^Error: profile must be convex and contain no interior points$/,
    );
    assert.throws(
      () => extrudeProfile({ profile: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }], depth: 1 }),
      /^Error: profile needs at least three non-collinear points$/,
    );
  });
});
