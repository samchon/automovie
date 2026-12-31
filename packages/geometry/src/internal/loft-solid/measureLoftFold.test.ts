import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftSolid } from "./ILoftSolid";
import { finishLoftSolidReading } from "./finishLoftSolidReading";
import { measureLoftFold } from "./measureLoftFold";
import { prepareLoftSolid } from "./prepareLoftSolid";

const LIMIT: number = 12;
/** Radius of the round of the gutter below. */
const GUTTER: number = 3;

/** A bar along y with a half round gutter in its front, which looks towards z. */
function bar(): ILoftSolid {
  const round: [number, number][] = Array.from({ length: 13 }, (_, i): [number, number] => {
    const turn: number = Math.PI * i / 12;
    return [GUTTER * Math.cos(turn), -GUTTER * Math.sin(turn)];
  });
  const outline: [number, number][] = [...round, [-6, 0], [-9, 0], [-12, 0], [-12, -6], [-12, -12], [0, -12], [12, -12], [12, -6], [12, 0], [9, 0], [6, 0]];
  const ring = (y: number): AutoMovieVector3Tuple[] => outline.map(([x, z]) => [x, y, z]);
  return prepareLoftSolid({
    detail: 0.75, rows: Array.from({ length: 9 }, (_, i) => ring(5 * i)), start: [0, 0, -7], end: [0, 40, -7],
  });
}

/** Radii at the vertices of the middle of the bar that a place holds. */
function radii(solid: ILoftSolid, holds: (x: number, z: number) => boolean): number[] {
  const { positions } = solid;
  return Array.from({ length: positions.length / 3 }, (_, v) => v)
    .filter((v) => Math.abs(positions[3 * v + 1]! - 20) < 6 && holds(positions[3 * v]!, positions[3 * v + 2]!))
    .map((v) => measureLoftFold(solid, v, LIMIT));
}

test("the ball at the bottom of a gutter has the radius of the gutter", () => {
  const read: number[] = radii(bar(), (x, z) => Math.abs(x) < 1 && z > -5);
  assert.ok(read.length > 0);
  for (const radius of read) assert.ok(Math.abs(radius - GUTTER) < 0.15 * GUTTER, `${radius}`);
});

test("a skin that is flat or raised leaves the ball as large as the limit", () => {
  const read: number[] = radii(bar(), (_, z) => z < -11);
  assert.ok(read.length > 0);
  for (const radius of read) assert.equal(radius, LIMIT);
});

test("reusing weight-times-normal products preserves bit-exact curvature lift and signed cut distances", () => {
  // Independent 18-mul reference matching original finishLoftSolidReading curvature lift.
  const directDistance = (
    positions: Float64Array,
    normals: Float64Array,
    v0: number,
    v1: number,
    v2: number,
    s1: number,
    s2: number,
    best: number,
    turns: number,
  ): { readonly distance: number; readonly normal: readonly [number, number, number] } => {
    const w0: number = 1 - s1 - s2;
    const p0: number = 3 * v0;
    const p1: number = 3 * v1;
    const p2: number = 3 * v2;
    const n0x: number = normals[p0]!;
    const n0y: number = normals[p0 + 1]!;
    const n0z: number = normals[p0 + 2]!;
    const n1x: number = normals[p1]!;
    const n1y: number = normals[p1 + 1]!;
    const n1z: number = normals[p1 + 2]!;
    const n2x: number = normals[p2]!;
    const n2y: number = normals[p2 + 1]!;
    const n2z: number = normals[p2 + 2]!;
    const x0: number = positions[p0]!;
    const y0: number = positions[p0 + 1]!;
    const z0: number = positions[p0 + 2]!;
    const x1: number = positions[p1]!;
    const y1: number = positions[p1 + 1]!;
    const z1: number = positions[p1 + 2]!;
    const x2: number = positions[p2]!;
    const y2: number = positions[p2 + 1]!;
    const z2: number = positions[p2 + 2]!;
    const nx: number = w0 * n0x + s1 * n1x + s2 * n2x;
    const ny: number = w0 * n0y + s1 * n1y + s2 * n2y;
    const nz: number = w0 * n0z + s1 * n1z + s2 * n2z;
    const fx: number = w0 * x0 + s1 * x1 + s2 * x2;
    const fy: number = w0 * y0 + s1 * y1 + s2 * y2;
    const fz: number = w0 * z0 + s1 * z1 + s2 * z2;
    let heights: number = 0;
    heights += w0 * n0x * x0;
    heights += w0 * n0y * y0;
    heights += w0 * n0z * z0;
    heights += s1 * n1x * x1;
    heights += s1 * n1y * y1;
    heights += s1 * n1z * z1;
    heights += s2 * n2x * x2;
    heights += s2 * n2y * y2;
    heights += s2 * n2z * z2;
    const rise: number = (heights - nx * fx - ny * fy - nz * fz) / 2;
    const away: number = Math.sqrt(best);
    return { distance: (turns > 0 ? -away : away) - rise, normal: [nx, ny, nz] };
  };

  // Test standard, large-offset cancellation, and near-zero signed-cut triangles.
  const baseSolid: ILoftSolid = bar();
  for (const offset of [0, 1e6, -1e6]) {
    const positions: Float64Array = Float64Array.from([
      offset + 0.1, offset - 0.2, offset + 0.3,
      offset + 1.4, offset + 0.5, offset - 0.1,
      offset - 0.3, offset + 1.2, offset + 0.8,
    ]);
    const normals: Float64Array = Float64Array.from([
      0.1, 0.2, 0.9746794344808963,
      -0.3, 0.4, 0.8660254037844386,
      0.2, -0.1, 0.9746794344808963,
    ]);
    const solid: ILoftSolid = {
      ...baseSolid,
      positions,
      normals,
      triangles: Int32Array.from([0, 1, 2]),
    };
    for (const [s1, s2, best, turns] of [
      [0.3, 0.4, 1e-4, 0],
      [0.3, 0.4, 1e-12, 1],
      [0.1234567, 0.7654321, 1e-18, 0],
      [1 / 3, 1 / 3, 1e-24, 1],
    ] as const) {
      const actual = finishLoftSolidReading(
        { solid, root: 0 },
        offset,
        offset,
        offset,
        0,
        best,
        s1,
        s2,
        turns,
      );
      assert.ok(actual !== null);
      const ref = directDistance(positions, normals, 0, 1, 2, s1, s2, best, turns);
      assert.ok(
        Object.is(actual.distance, ref.distance),
        `offset=${offset} s1=${s1} s2=${s2}: ${actual.distance} !== ${ref.distance}`,
      );
      for (let c: number = 0; c < 3; ++c)
        assert.ok(Object.is(actual.normal[c], ref.normal[c]));
    }
    // On-surface exact projection (best = 0 at exact vertex 0 so exact distance is 0 even at +/-1e6).
    const onSurface = finishLoftSolidReading(
      { solid, root: 0 },
      positions[0]!,
      positions[1]!,
      positions[2]!,
      0,
      0,
      0,
      0,
      1,
    );
    assert.ok(onSurface !== null);
    const refSurface = directDistance(positions, normals, 0, 1, 2, 0, 0, 0, 1);
    assert.ok(Object.is(onSurface.distance, refSurface.distance));
    for (let c: number = 0; c < 3; ++c)
      assert.ok(Object.is(onSurface.normal[c], refSurface.normal[c]));
  }
});
