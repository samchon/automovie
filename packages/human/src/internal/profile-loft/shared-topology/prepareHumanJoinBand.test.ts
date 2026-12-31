import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import { boundHumanPatchDeviation } from "./boundHumanPatchDeviation";
import { certifyHumanContour } from "./certifyHumanContour";
import { certifyHumanJoinPatch } from "./certifyHumanJoinPatch";
import { certifyProjectedJoin } from "./certifyProjectedJoin";
import { prepareHumanJoinBand } from "./prepareHumanJoinBand";

type Point = AutoMovieVector3Tuple;

test("two bands with varying handle length share the wrap derivative and mixed derivative", () => {
  const rows = Array.from({ length: 12 }, (_, i) => {
    const a = Math.PI * i / 6;
    return Array.from({ length: 4 }, (_, j): Point => [
      10 * AutoMovieGeometryMath.cos(a), j * (2 + 0.5 * AutoMovieGeometryMath.sin(a)), 10 * AutoMovieGeometryMath.sin(a),
    ]);
  });
  const band = prepareHumanJoinBand(rows);
  const first = band.ids(0);
  const last = band.ids(11);
  for (let j = 0; j < 4; ++j) {
    const k = 4 * j;
    assert.equal(last[k + 3], first[k]);
    const a = band.controls[last[k + 2]!]!;
    const b = band.controls[first[k]!]!;
    const c = band.controls[first[k + 1]!]!;
    for (let q = 0; q < 3; ++q) assert.ok(Math.abs(2 * b[q]! - a[q]! - c[q]!) < 1e-12);
  }
  // The height derivative changes along the meridian because its span
  // changes around the ring. A derivative of unit directions loses it.
  assert.ok(Math.abs(band.transverse(0, 1)[1] - 0.75) < 1e-12);
  assert.equal(certifyProjectedJoin(rows), undefined);
  assert.ok(certifyProjectedJoin(rows, 1e-9));
  rows[3]![2] = rows[3]![1]!;
  assert.ok(certifyProjectedJoin(rows));
});

test("oriented corners alone cannot certify the interior of a cubic patch", () => {
  const patch = (u: number[]): Point[] => Array.from({ length: 16 }, (_, i) =>
    [u[i % 4]!, Math.floor(i / 4), 0] as Point);
  assert.ok(certifyHumanJoinPatch(patch([0, 1, 2, 3])));
  // The two endpoint slopes are positive while the middle slope is negative.
  assert.ok(!certifyHumanJoinPatch(patch([0, 4, -1, 3])));
});

test("the physical accuracy controls both pure and mixed derivatives of an oriented patch", () => {
  const arch = Array.from({ length: 16 }, (_, i): Point => {
    const u = i % 4;
    return [u, Math.floor(i / 4), u === 1 || u === 2 ? 2 : 0];
  });
  const twist = Array.from({ length: 16 }, (_, i): Point => {
    const u = i % 4, v = Math.floor(i / 4);
    return [u, v, u * v];
  });
  for (const [patch, error] of [[arch, 1.5], [twist, 2.25]] as const) {
    assert.equal(boundHumanPatchDeviation(patch, 0), error);
    assert.equal(boundHumanPatchDeviation(patch, 1), error / 4);
    const limit = error / (64 * 64);
    assert.ok(certifyHumanJoinPatch(patch, limit));
    assert.ok(!certifyHumanJoinPatch(patch, limit / 2));
  }
});

test("pre-seal certification uses actual winding and passes a refittable query to the consumer", () => {
  const builder = new HumanQuadManifoldBuilder();
  const points: Point[] = [[0, 0, 0], [4, 0, 0], [0, 4, 0], [1, 1, -1], [1, 1, 1], [3, 1, 1]];
  for (const p of points) builder.addVertexXYZ(...p, 0, 0, 0);
  builder.addTri(0, 1, 2);
  builder.addTri(3, 4, 5);
  const surface = builder.finalize(["skin"], [], true, false);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const slopes = {
    nx: new Float64Array(6), ny: new Float64Array(6), nz: new Float64Array(6).fill(-1),
  };
  let refits = 0;
  certifyHumanContour(surface, slopes, () => {
    throw new Error("There is no web in this fixture.");
  }, 0.0001, notes, (inspect) => {
    ++refits;
    const offset = surface.positions.slice();
    for (let i = 9; i < offset.length; i += 3) offset[i]! += 1;
    assert.equal(inspect(offset).crossings.length, 0);
  });
  assert.equal(refits, 1);
  assert.ok(notes.some((note) => note.detail.includes("reversed or degenerate")));
  assert.ok(notes.some((note) => note.detail.includes("strict crossings") && note.detail.includes("with")));
});
