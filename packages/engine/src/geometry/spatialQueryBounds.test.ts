import { AutoMovieEngineGeometry as Geometry } from "@automovie/engine";
import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";

describe("spatial query bounds", () => {
  test("returns a full squared point distance or the first partial sum beyond the cutoff", () => {
    const box = { low: [0, 0, 0], high: [1, 1, 1] };
    assert.equal(Geometry.boundMeshQueryPoint(box, [0.5, 0.5, 0.5]), 0);
    assert.equal(Geometry.boundMeshQueryPoint(box, [3, 0.5, 0.5]), 4);
    const beyond = [2, 3, -1];
    assert.equal(Geometry.boundMeshQueryPoint(box, beyond), 6);
    for (const [cutoff, partial] of [[0.5, 1], [3, 5], [6, 6]] as const)
      assert.equal(Geometry.boundMeshQueryPoint(box, beyond, cutoff), partial);
  });

  test("retains prepared candidate identities and separates overlapping and shared cells", () => {
    const entries = [box(3, 0), box(0, 1.5), box(1, 2.2), box(2, 5)];
    const index = Geometry.buildMeshQueryHierarchy(entries.slice());
    const subject = box(-1, 1);
    const overlap = Geometry.collectSpatialQueryCandidates(index, subject, 1, "overlap");
    assert.equal(overlap[0], entries[1]);
    assert.deepEqual(overlap.map(({ ordinal }) => ordinal), [0, 3]);
    assert.deepEqual(Geometry.collectSpatialQueryCandidates(index, subject, 1, "shared-cell")
      .map(({ ordinal }) => ordinal), [0, 3, 1]);
    assert.deepEqual(Geometry.collectSpatialQueryCandidates(index, subject, Infinity, "shared-cell")
      .map(({ ordinal }) => ordinal), [0, 1, 2, 3]);
    for (const cell of [0, -1])
      assert.throws(() => Geometry.collectSpatialQueryCandidates(index, subject, cell, "overlap"), /positive cell width/);
  });

  test("accepts the count minimum and refuses a smaller sample count with its label", () => {
    Geometry.countAtLeast(3, 3, "segments");
    Geometry.countAtLeast(8, 3, "segments");
    assert.throws(() => Geometry.countAtLeast(2, 3, "segments"), /segments must be a safe integer >= 3/);
  });
});

function box(ordinal: number, x: number): IAutoMovieSpatialQueryEntry {
  return {
    ordinal, low: [x, 0, 0], high: [x + 1, 1, 1], centre: [x + 0.5, 0.5, 0.5],
  };
}
