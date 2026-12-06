import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { revolveProfile } from "./revolveProfile";

describe("revolveProfile", (): void => {
  test("revolves a vertical segment into an outward seam-closed tube", (): void => {
    const mesh: IAutoMovieMesh = revolveProfile({ profile: [{ x: 1, y: 0 }, { x: 1, y: 1 }], segments: 4 });
    // Five seam-inclusive meridians of two points, one quad per segment.
    assert.equal(mesh.positions.length, 10 * 3);
    assert.deepEqual(mesh.indices!.slice(0, 6), [0, 1, 2, 1, 3, 2]);
    assert.equal(mesh.indices!.length, 4 * 6);
    // The chart runs from 2 pi times the radius down to 0 and along the meridian length.
    const startUvs: number[] = mesh.uvs!.slice(0, 4);
    [2 * Math.PI, 0, 2 * Math.PI, 1].forEach((expected: number, at: number): void => {
      assert.ok(Math.abs(startUvs[at]! - expected) <= 1e-15, `uv[${at}] ${startUvs[at]}`);
    });
    assert.deepEqual(mesh.uvs!.slice(16, 20), [0, 0, 0, 1]);
    // The seam vertex and its last-meridian twin share one accumulated, outward, level normal.
    const seam: number[] = mesh.normals!.slice(0, 3);
    assert.deepEqual(mesh.normals!.slice(24, 27), seam);
    assert.ok(seam[0]! > 0 && Math.abs(seam[1]!) < 1e-12 && Math.abs(Math.hypot(...seam) - 1) < 1e-12, `seam ${seam}`);
  });

  test("welds an on-axis point's normal across every meridian", (): void => {
    // The meridian runs up from the rim to the apex, the winding that faces outward.
    const mesh: IAutoMovieMesh = revolveProfile({ profile: [{ x: 1, y: 0 }, { x: 0, y: 1 }], segments: 4 });
    const apex: number[][] = [1, 3, 5, 7, 9].map((vertex: number): number[] => mesh.normals!.slice(3 * vertex, 3 * vertex + 3));
    for (const normal of apex) assert.deepEqual(normal, apex[0]);
    assert.ok(apex[0]![1]! > 0.99, `apex ${apex[0]}`);
  });

  test("refuses a single point, fewer than three segments and a negative radius", (): void => {
    assert.throws(() => revolveProfile({ profile: [{ x: 1, y: 0 }], segments: 4 }), /^Error: revolve profile needs at least two points$/);
    assert.throws(
      () => revolveProfile({ profile: [{ x: 1, y: 0 }, { x: 1, y: 1 }], segments: 2 }),
      /^Error: revolve segments must be a safe integer >= 3$/,
    );
    assert.throws(
      () => revolveProfile({ profile: [{ x: 1, y: 0 }, { x: -1, y: 1 }], segments: 4 }),
      /^Error: revolve profile\[1\] radius must be >= 0$/,
    );
  });
});
