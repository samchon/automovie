import type { IAutoMovieHeightRule } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareGroundBed } from "./prepareGroundBed";
import { subtractBed } from "./subtractBed";

describe("subtractBed", (): void => {
  test("reuses precomputed clip edge normals across multiple polygons and preserves reversed crossing parity (MX44)", (): void => {
    let cornerReads: number = 0;
    const rawArea: readonly IAutoMovieHeightRule.IBedCorner[] = [
      { x: 0, z: 0 },
      { x: 4, z: 0 },
      { x: 4, z: 4 },
      { x: 0, z: 4 },
    ];
    const bed = prepareGroundBed({
      polygon: [...rawArea],
      height: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
      margin: 0,
      cut: 0.5,
      fill: 0.5,
    });
    const trackedArea: readonly IAutoMovieHeightRule.IBedCorner[] = rawArea.map((c) => ({
      get x() { ++cornerReads; return c.x; },
      get z() { ++cornerReads; return c.z; },
    }));
    const polyA: readonly IAutoMovieHeightRule.IBedCorner[] = [
      { x: -1, z: 1 }, { x: 2, z: 1 }, { x: 2, z: 3 }, { x: -1, z: 3 },
    ];
    const polyB: readonly IAutoMovieHeightRule.IBedCorner[] = [
      { x: 2, z: 1 }, { x: 5, z: 1 }, { x: 5, z: 3 }, { x: 2, z: 3 },
    ];
    const refA = subtractBed(polyA, rawArea, 1e-9);
    const refB = subtractBed(polyB, rawArea, 1e-9);
    cornerReads = 0;
    const fastA = subtractBed(polyA, trackedArea, 1e-9, bed.edges);
    const fastB = subtractBed(polyB, trackedArea, 1e-9, bed.edges);
    assert.deepEqual(fastA, refA);
    assert.deepEqual(fastB, refB);
    // When precomputed edges are supplied, area vertices are never re-read to recompute edge normals.
    assert.equal(cornerReads, 0);

    // Control: reversed edge winding gives bit-identical crossing coordinates and all-outside returns whole.
    const reversed: readonly IAutoMovieHeightRule.IBedCorner[] = [...polyA].reverse();
    const revOut = subtractBed(reversed, rawArea, 1e-9, bed.edges);
    assert.ok(revOut.inside !== null && fastA.inside !== null);
    const sortCorners = (ring: readonly IAutoMovieHeightRule.IBedCorner[]) =>
      [...ring].sort((a, b) => a.x - b.x || a.z - b.z);
    assert.deepEqual(sortCorners(revOut.inside), sortCorners(fastA.inside));

    const far: readonly IAutoMovieHeightRule.IBedCorner[] = [
      { x: 10, z: 10 }, { x: 12, z: 10 }, { x: 12, z: 12 },
    ];
    const whole = subtractBed(far, rawArea, 1e-9, bed.edges);
    assert.equal(whole.inside, null);
    assert.equal(whole.outside.length, 1);
    assert.equal(whole.outside[0], far);
  });
});
