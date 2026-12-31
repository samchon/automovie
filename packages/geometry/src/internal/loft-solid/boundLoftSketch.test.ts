import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { listTestLofts } from "../test/loft-solid/listTestLofts";
import type { ILoftSolid } from "./ILoftSolid";
import { boundLoftSketch } from "./boundLoftSketch";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { readLoftChart } from "./readLoftChart";

const { cos, sin } = AutoMovieGeometryMath;

test("the box of a ring holds every triangle between its sketches, and its rise holds that of the samples", () => {
  for (const { name, sketch } of listTestLofts(0.5)) {
    const { spans, rises, whole, rise, extent } = boundLoftSketch(sketch);
    const solid: ILoftSolid = prepareLoftSolid(sketch);
    const { positions, triangles, charts, period } = solid;
    assert.equal(rises.length, period || sketch.rows.length + 1);
    for (let k: number = 0; k < triangles.length; k += 3) {
      const vertices: [number, number, number] = [triangles[k]!, triangles[k + 1]!, triangles[k + 2]!];
      const [middle]: [number, number] = readLoftChart(charts, period, { vertices, shares: [1 / 3, 1 / 3, 1 / 3] });
      const ring: number = period ? (Math.floor(middle) + period) % period : Math.floor(middle) + 1;
      for (const v of vertices) for (let a: number = 0; a < 3; ++a) {
        const x: number = positions[3 * v + a]!;
        assert.ok(x >= spans[6 * ring + a]! - 1e-12 && x <= spans[6 * ring + 3 + a]! + 1e-12, `${name}: ${x} on axis ${a} of ring ${ring}`);
      }
    }
    for (let a: number = 0; a < 3; ++a) {
      assert.equal(whole[a], Math.min(...rises.map((_, i) => spans[6 * i + a]!)));
      assert.equal(whole[a + 3], Math.max(...rises.map((_, i) => spans[6 * i + 3 + a]!)));
    }
    assert.ok(solid.rise <= rise + 1e-12, name);
    assert.equal(rise, Math.max(...rises));
    assert.equal(extent, Math.max(...whole.map(Math.abs)));
  }
});

test("the box of a ring in the middle of a plain tube is little wider than the tube", () => {
  const { spans } = boundLoftSketch({
    detail: 1, start: [0, -3, 0], end: [0, 39, 0],
    rows: Array.from({ length: 13 }, (_, i) => Array.from({ length: 16 }, (__, j): AutoMovieVector3Tuple =>
      [5 * cos(Math.PI * j / 8), 3 * i, 5 * sin(Math.PI * j / 8)])),
  });
  // The arcs between the points rise by a tenth. The bound counts that once round the tube and once more along it.
  const middle: Float64Array = spans.subarray(6 * 6, 7 * 6);
  for (const a of [0, 2]) assert.ok(middle[a]! > -5.5 && middle[a + 3]! < 5.5, `${middle}`);
});
