import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { prepareLoftNodeSlabs } from "./prepareLoftNodeSlabs";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { sumTriangleDipoles } from "./sumTriangleDipoles";

test("a straight length of a tube has two rings for each sketch, however fine the detail", () => {
  /** Places along the tube at which it has a ring or a tip. */
  const rings = (sketches: number, detail: number): number => {
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: sketches }, (_, i) => {
      const y: number = 4 * i;
      return [[4, y, 0], [0, y, 4], [-4, y, 0], [0, y, -4]];
    });
    const { charts } = prepareLoftSolid({ rows, start: [0, -4, 0], end: [0, 4 * sketches, 0], detail });
    return new Set(charts.filter((_, i) => i % 2 === 0)).size;
  };
  // The bend at the round ends falls to a quarter from sketch to sketch, so none is left in the middle.
  for (const detail of [0.5, 0.125]) assert.equal(rings(24, detail) - rings(14, detail), 2 * 10);
});

test("a line that turns at a sketch runs straight up to it on both sides, and the other lines stay as they were", () => {
  // A tube that widens as a cone from its middle sketch on. The bend at the round ends falls to a quarter from sketch to sketch.
  const radius = (y: number): number => 10 + Math.max(0, y) / 2;
  const middle: number = 20;
  const rows: AutoMovieVector3Tuple[][] = Array.from({ length: 2 * middle + 1 }, (_, i) => {
    const y: number = 4 * (i - middle);
    return Array.from({ length: 8 }, (__, j): AutoMovieVector3Tuple => {
      const turn: number = Math.PI * j / 4;
      return [radius(y) * AutoMovieGeometryMath.cos(turn), y, radius(y) * AutoMovieGeometryMath.sin(turn)];
    });
  });
  const build = (turns: ILoftSolidSketch["turns"]): ILoftSolid =>
    prepareLoftSolid({ rows, start: [0, -84, 0], end: [0, 84, 0], detail: 1, turns });
  /** Samples of a point's line beside the middle sketch: height, distance from the axis, and the normal along both. */
  const line = ({ charts, positions: p, normals: n }: ILoftSolid, j: number): [number, number, number, number][] =>
    Array.from({ length: charts.length / 2 }, (_, v) => v)
      .filter((v) => Math.abs(charts[2 * v]! - middle) <= 1 && Math.abs(charts[2 * v + 1]! - j / 8) < 1e-12)
      .map((v): [number, number, number, number] => {
        const far: number = hypotBinary64(p[3 * v]!, p[3 * v + 2]!);
        return [p[3 * v + 1]!, far, n[3 * v + 1]!, (n[3 * v]! * p[3 * v]! + n[3 * v + 2]! * p[3 * v + 2]!) / far];
      });
  const [smooth, turned] = [build(undefined), build([{ row: middle, points: [0, 3] }])];
  for (const j of [0, 3]) {
    assert.ok(line(smooth, j).some(([y, far]) => Math.abs(far - radius(y)) > 0.05));
    const samples: [number, number, number, number][] = line(turned, j);
    for (const [y, far] of samples) assert.ok(Math.abs(far - radius(y)) < 1e-9, `${far} at ${y}`);
    // The middle sketch has both normals: level on the tube, and leaning down by one half on the cone.
    const leans: number[] = samples.filter(([y]) => Math.abs(y) < 1e-12).map(([, , down, out]) => down / out);
    assert.equal(leans.length, 2);
    [0, -0.5].forEach((lean, k) => assert.ok(Math.abs(leans[k]! - lean) < 1e-9, `${leans}`));
  }
  for (const j of [1, 6]) {
    const known: Map<number, number> = new Map(line(smooth, j).map(([y, far]) => [Math.round(1e6 * y), far]));
    const shared = line(turned, j).filter(([y]) => known.has(Math.round(1e6 * y)));
    assert.ok(shared.length > 4);
    for (const [y, far] of shared) assert.ok(Math.abs(known.get(Math.round(1e6 * y))! - far) < 1e-12);
  }
});

test("refining a loft samples each outline without rereading its control points", () => {
  const rows: AutoMovieVector3Tuple[][] = [0, 1, 2].map(
    (y: number): AutoMovieVector3Tuple[] => [[4, y, 0], [0, y, 4], [-4, y, 0], [0, y, -4]],
  );
  let reads: number = 0;
  const counted: AutoMovieVector3Tuple[][] = rows.map((row) =>
    row.map((point) => new Proxy(point, {
      get(target, key): unknown {
        if (key === "0" || key === "1" || key === "2") ++reads;
        return Reflect.get(target, key);
      },
    })),
  );
  const build = (detail: number, rings: AutoMovieVector3Tuple[][]): ILoftSolid =>
    prepareLoftSolid({ rows: rings, start: [0, -1, 0], end: [0, 3, 0], detail });
  const coarse: ILoftSolid = build(0.5, counted);
  const first: number = reads;
  assert.ok(first > 0);
  reads = 0;
  const fine: ILoftSolid = build(0.25, counted);
  assert.ok(fine.positions.length > coarse.positions.length);
  assert.equal(reads, first);
  assert.deepEqual(fine, build(0.25, rows));
});

test("preserves declared section widths across interior loft extrema without bulging or pinching (#8103, #8181)", () => {
  // High-detail loft with a constant-width middle barrel between tapered ends:
  // interior section radii must stay within the declared straight-section envelope (no overshoot bulge
  // and no unintended pinched waist) while smooth curved sections stay C2-continuous.
  const radii: readonly number[] = [3, 5, 6, 6, 6, 6, 6, 5, 3];
  const rows: AutoMovieVector3Tuple[][] = radii.map((r, i) => {
    const y: number = i * 4;
    return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
      const a: number = (Math.PI * j) / 8;
      return [r * AutoMovieGeometryMath.cos(a), y, r * AutoMovieGeometryMath.sin(a)];
    });
  });
  const solid: ILoftSolid = prepareLoftSolid({
    detail: 0.5,
    rows,
    start: [0, -3, 0],
    end: [0, 35, 0],
  });
  let minMidR: number = Infinity;
  let maxMidR: number = 0;
  let midSamples: number = 0;
  for (let v: number = 0; v < solid.positions.length / 3; ++v) {
    const y: number = solid.positions[3 * v + 1]!;
    if (y >= 12 && y <= 20) {
      const r: number = hypotBinary64(solid.positions[3 * v]!, solid.positions[3 * v + 2]!);
      if (r < minMidR) minMidR = r;
      if (r > maxMidR) maxMidR = r;
      ++midSamples;
    }
  }
  assert.ok(midSamples > 32);
  // Mid-barrel stays tightly bound to declared radius 6 (neither bulging > 6.15 nor pinching < 5.85).
  assert.ok(maxMidR <= 6.15, `interior loft bulged to ${maxMidR}`);
  assert.ok(minMidR >= 5.85, `interior loft pinched to ${minMidR}`);
  // Positive outward volume and nonzero unit normals everywhere.
  assert.ok(solid.triangles.length > 0);
  for (let v: number = 0; v < solid.normals.length / 3; ++v) {
    const len: number = hypotBinary64(
      solid.normals[3 * v]!,
      solid.normals[3 * v + 1]!,
      solid.normals[3 * v + 2]!,
    );
    assert.ok(Math.abs(len - 1) < 1e-9, `non-unit normal ${len} at ${v}`);
  }
});

test("prepareLoftNodeSlabs reuses dipole node areas without recomputing triangle cross products", () => {
  const rows: AutoMovieVector3Tuple[][] = [0, 1, 2, 3, 4].map((i) => {
    const y: number = 3 * i;
    const r: number = 4 + 0.5 * i;
    return Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
      const a: number = (Math.PI * j) / 6;
      return [r * AutoMovieGeometryMath.cos(a), y, r * AutoMovieGeometryMath.sin(a)];
    });
  });
  const solid: ILoftSolid = prepareLoftSolid({
    detail: 0.8,
    rows,
    start: [0, -3, 0],
    end: [0, 15, 0],
  });
  const areas: Float64Array = new Float64Array(solid.nodes.length / 2);
  const dipoles: Float64Array = sumTriangleDipoles(
    solid.positions,
    solid.triangles,
    solid.nodes,
    areas,
  );
  assert.deepEqual(dipoles, solid.dipoles);

  let posReadsNoAreas: number = 0;
  const countedNoAreas: Float64Array = new Proxy(solid.positions, {
    get(target, prop): unknown {
      if (typeof prop === "string" && /^\d+$/.test(prop)) ++posReadsNoAreas;
      const val: unknown = Reflect.get(target, prop, target);
      return typeof val === "function" ? val.bind(target) : val;
    },
  });
  const slabsDirect = prepareLoftNodeSlabs(
    countedNoAreas,
    solid.triangles,
    solid.nodes,
    solid.bounds,
    dipoles,
  );

  let posReadsWithAreas: number = 0;
  const countedWithAreas: Float64Array = new Proxy(solid.positions, {
    get(target, prop): unknown {
      if (typeof prop === "string" && /^\d+$/.test(prop)) ++posReadsWithAreas;
      const val: unknown = Reflect.get(target, prop, target);
      return typeof val === "function" ? val.bind(target) : val;
    },
  });
  const slabsReused = prepareLoftNodeSlabs(
    countedWithAreas,
    solid.triangles,
    solid.nodes,
    solid.bounds,
    dipoles,
    areas,
  );

  assert.deepEqual(slabsReused, slabsDirect);
  assert.deepEqual(slabsReused, solid.nodeSlabs);
  // Skipping the duplicate triangle area cross-product pass cuts position reads by 9 * triCount.
  const triCount: number = solid.triangles.length / 3;
  assert.ok(
    posReadsNoAreas - posReadsWithAreas >= 9 * triCount,
    `expected >= ${9 * triCount} fewer position reads, got ${posReadsNoAreas} vs ${posReadsWithAreas}`,
  );
});

test("lightweight preparation matches full winding, normals, positions, charts, and root bounds on translated thin solids", () => {
  for (const offset of [0, 1e6]) {
    for (const flip of [false, true]) {
      const baseRows: AutoMovieVector3Tuple[][] = [0, 0.25, 0.5].map((y) => {
        const ring: AutoMovieVector3Tuple[] = Array.from({ length: 8 }, (_, j): AutoMovieVector3Tuple => {
          const a: number = (Math.PI * j) / 4;
          return [
            offset + 0.05 * AutoMovieGeometryMath.cos(a),
            offset + y,
            offset + 0.02 * AutoMovieGeometryMath.sin(a),
          ];
        });
        return flip ? ring.slice().reverse() : ring;
      });
      const sketch: ILoftSolidSketch = {
        detail: 0.2,
        rows: baseRows,
        start: [offset, offset - 0.1, offset],
        end: [offset, offset + 0.6, offset],
      };
      const full: ILoftSolid = prepareLoftSolid(sketch, false);
      const light: ILoftSolid = prepareLoftSolid(sketch, true);
      assert.equal(light.reversed, full.reversed);
      assert.deepEqual(light.positions, full.positions);
      assert.deepEqual(light.normals, full.normals);
      assert.deepEqual(light.charts, full.charts);
      assert.deepEqual(light.bounds, full.bounds.subarray(0, 6));
      assert.equal(light.triangles.length, 0);
      assert.equal(light.nodes.length, 0);
    }
  }
});
