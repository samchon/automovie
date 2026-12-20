import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { revolveMeridians } from "./revolveMeridians";

describe("revolveMeridians", (): void => {
  test("refuses unrepresentable packed arrays before reading any coordinates", () => {
    let reads: number = 0;
    const profile = [
      { get x(): number { ++reads; return 1; }, y: 0 },
      { x: 1, y: 1 },
    ];
    for (const segments of [3.5, NaN, Infinity, Number.MAX_SAFE_INTEGER])
      assert.throws(() => revolveMeridians({ profile, segments }), /safe integer|capacity/);
    assert.equal(reads, 0);
    assert.equal(revolveMeridians({ profile, segments: 3 }).positions.length, 24);
    assert.ok(reads > 0);
  });

  test("refuses invalid metric coordinates and overflowing meridian lengths", () => {
    for (const point of [{ x: NaN, y: 0 }, { x: 1, y: Infinity }, { x: Number.MAX_VALUE, y: 0 }])
      assert.throws(() => revolveMeridians({ profile: [point, { x: 1, y: 0 }], segments: 4 }), /finite coordinates/);
    const profile = [{ x: 1, y: -Number.MAX_VALUE }, { x: 1, y: Number.MAX_VALUE }];
    assert.throws(() => revolveMeridians({ profile, segments: 4 }), /length must be finite/);
    const wide = [{ x: 1e200, y: 0 }, { x: 1e200, y: 1e200 }];
    assert.throws(() => revolveMeridians({ profile: wide, segments: 4 }), /normals must be representable/);
  });

  test("revolves a vertical segment into an outward seam-closed tube", (): void => {
    const mesh: IAutoMovieMesh = revolveMeridians({ profile: [{ x: 1, y: 0 }, { x: 1, y: 1 }], segments: 4 });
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
    const mesh: IAutoMovieMesh = revolveMeridians({ profile: [{ x: 1, y: 0 }, { x: 0, y: 1 }], segments: 4 });
    const apex: number[][] = [1, 3, 5, 7, 9].map((vertex: number): number[] => mesh.normals!.slice(3 * vertex, 3 * vertex + 3));
    for (const normal of apex) assert.deepEqual(normal, apex[0]);
    assert.ok(apex[0]![1]! > 0.99, `apex ${apex[0]}`);
  });

  test("closes a profile that meets the axis at both ends with zero-area pole triangles in shared seam meridians", (): void => {
    const mesh: IAutoMovieMesh = revolveMeridians({
      profile: [{ x: 0, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: 0, y: 1 }],
      segments: 8,
    });
    // Nine seam-inclusive meridians of four points; three quads per segment.
    assert.equal(mesh.positions.length, 9 * 4 * 3);
    assert.equal(mesh.indices!.length, 8 * 3 * 2 * 3);
    // Each pole quad has two corners on the axis, so one of its two triangles
    // spans no area: one per segment at each pole.
    let degenerate: number = 0;
    for (let t: number = 0; t < mesh.indices!.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k: number): number[] => mesh.positions.slice(3 * mesh.indices![t + k]!, 3 * mesh.indices![t + k]! + 3));
      const u: number[] = [0, 1, 2].map((k: number): number => b![k]! - a![k]!);
      const v: number[] = [0, 1, 2].map((k: number): number => c![k]! - a![k]!);
      if (Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) <= 1e-12) ++degenerate;
    }
    assert.equal(degenerate, 8 * 2);
  });

  test("refuses a single point, fewer than three segments and a negative radius", (): void => {
    assert.throws(() => revolveMeridians({ profile: [{ x: 1, y: 0 }], segments: 4 }), /^Error: revolve profile needs at least two points$/);
    assert.throws(
      () => revolveMeridians({ profile: [{ x: 1, y: 0 }, { x: 1, y: 1 }], segments: 2 }),
      /^Error: revolve segments must be a safe integer >= 3$/,
    );
    assert.throws(
      () => revolveMeridians({ profile: [{ x: 1, y: 0 }, { x: -1, y: 1 }], segments: 4 }),
      /^Error: revolve profile\[1\] radius must be >= 0$/,
    );
  });
});
