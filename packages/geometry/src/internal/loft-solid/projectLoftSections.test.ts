import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listTestLofts } from "../test/loft-solid/listTestLofts";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { projectLoftSections } from "./projectLoftSections";

test("a line reads each crossed cell once for both its box and its exact depth", () => {
  for (const n of [8, 16]) {
    // Parallel walls at integer depths alternate entry and exit.
    const points: number[] = [];
    for (let x: number = 1; x <= n; ++x) {
      const side: number = x % 2 ? -n : n;
      points.push(x, -side, -n, x, side, -n, x, side, n, x, -side, n);
    }
    let reads: number = 0;
    const positions = new Proxy(new Float64Array(points), {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const solid: ILoftSolid = {
      detail: 1, rise: 0, period: 0, positions,
      sections: Int32Array.from({ length: 4 * n }, (_, i) => i),
      bounds: new Float64Array([
        1, -n, -n, n, n, n,
        1, -n, -n, n / 2, n, n,
        n / 2 + 1, -n, -n, n, n, n,
      ]),
      nodes: new Int32Array([1, 2, 0, -n / 2, n / 2, -n / 2]),
      triangles: new Int32Array(), normals: new Float64Array(),
      charts: new Float64Array(), dipoles: new Float64Array(),
    };
    const part: ILoftComposition.IPart = { type: "part", name: "walls", solid, root: 0, frame: null };
    for (const direction of [1, -1]) {
      reads = 0;
      const line = projectLoftSections(part, null, [0, 0, 0], [direction, 0.25, -0.25]);
      assert.equal(reads, 12 * n);
      assert.deepEqual(line, {
        ambiguous: false,
        boundaries: Array.from({ length: n }, (_, i) => ({
          part: "walls", t: direction > 0 ? i + 1 : i - n, exit: i % 2 === 1, cut: false,
        })),
      });
    }
  }
});

test("inherited line limits agree with visiting every cell of curved and collapsed sections", () => {
  const axes: AutoMovieVector3Tuple[] = [[1, 0, 0], [0, -1, 0], [1, -2, 3], [-3, 1, 2], [Number.MIN_VALUE, 1, 0]];
  for (const { sketch } of listTestLofts(1)) {
    const solid = prepareLoftSolid(sketch, false, true);
    const part: ILoftComposition.IPart = { type: "part", name: "curve", solid, root: 0, frame: null };
    const all = { ...part, solid: { ...solid, nodes: new Int32Array([0, -solid.triangles.length / 3]) } };
    const origins: AutoMovieVector3Tuple[] = [[0, 4, 0], [solid.bounds[0]!, 0, 0], [9, 0, 0]];
    if (sketch.start) origins.push(sketch.start);
    for (const origin of origins)
      for (const axis of axes)
        assert.deepEqual(projectLoftSections(part, null, origin, axis), projectLoftSections(all, null, origin, axis));
  }
});
