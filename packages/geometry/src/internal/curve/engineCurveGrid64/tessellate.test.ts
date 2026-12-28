import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieCubicBezierCurve64, IAutoMovieCurveGrid64 } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { quarterArcSpan } from "../../test/engine/quarterArcSpan";
import { sampleSimplex } from "../../test/engine/sampleSimplex";
import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
import { tessellate } from "./tessellate";

// Straight 3 mm paths along x at height z: the grid of two is the flat 3 by 1 mm strip.
const path = (z: number, scale: number = 1): IAutoMovieCubicBezierCurve64 => ({
  type: "cubicBezier",
  name: `path-${z}`,
  closed: false,
  unit: "mm",
  phaseUnit: "normalized",
  phaseIntervals: [1],
  spans: [
    [
      [0, 0, z],
      [scale, 0, z],
      [2 * scale, 0, z],
      [3 * scale, 0, z],
    ],
  ],
});
const input: IAutoMovieCurveGrid64.IInput = {
  name: "curve-grid",
  topologyDomain: "curve-grid-instance",
  stations: [0, 1],
  paths: [path(0), path(1)],
  resolutionMm: 1,
  guides: [0, 1],
  maxVertices: 128,
};
const area = (positions: ArrayLike<number>, indices: ArrayLike<number>): number => {
  let sum: number = 0;
  for (let t: number = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k: number): number[] => [0, 1, 2].map((a: number): number => positions[3 * indices[t + k]! + a]!));
    const u: number[] = [0, 1, 2].map((k: number): number => b![k]! - a![k]!);
    const v: number[] = [0, 1, 2].map((k: number): number => c![k]! - a![k]!);
    sum += AutoMovieGeometryMath.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2;
  }
  return sum;
};

describe("tessellate", () => {
  test("preserves a constant coordinate through both directions of a translated grid", () => {
    const paths: IAutoMovieCubicBezierCurve64[] = [0, 3].map((z) => ({
      ...path(z),
      spans: [[[0, 90, z], [1, 90, z], [2, 90, z], [3, 90, z]]],
    }));
    const result = tessellate({ ...input, paths, guides: [0, 0.1, 0.3, 1] });
    assert.ok(result.success);
    const { positions } = result.value.mesh;
    for (let i: number = 1; i < positions.length; i += 3)
      assert.equal(positions[i], 0.09);
  });

  test("covers the flat strip exactly, in metres, from path start to end and station to station", () => {
    const result = tessellate(input);
    assert.ok(result.success);
    const out = result.value;
    assert.equal(out.counts.paths, 2);
    assert.equal(out.counts.inputSpans, 2);
    assert.equal(out.counts.triangles, out.mesh.indices!.length / 3);
    assert.equal(out.counts.omittedZeroAreaTriangles, 0);
    assert.ok(Math.abs(area(out.mesh.positions, out.mesh.indices!) - 3e-6) < 1e-18);
    for (let i: number = 0; i < out.mesh.positions.length; i += 3) {
      const [x, y, z] = out.mesh.positions.slice(i, i + 3);
      assert.ok(x! >= 0 && x! <= 0.003 + 1e-18 && y === 0 && z! >= 0 && z! <= 0.001 + 1e-18, `${i}`);
    }
    // Every face of the strip turns to one side of its plane y = 0, and so does every normal.
    const [a, b, c] = [0, 1, 2].map((k: number) => out.mesh.positions.slice(3 * out.mesh.indices![k]!, 3 * out.mesh.indices![k]! + 3));
    const side: number = Math.sign((b![2]! - a![2]!) * (c![0]! - a![0]!) - (b![0]! - a![0]!) * (c![2]! - a![2]!));
    out.mesh.normals!.forEach((value: number, i: number): void =>
      assert.ok(Math.abs(value - (i % 3 === 1 ? side : 0)) < 1e-15, `normal ${i}: ${value}`),
    );
    assert.deepEqual([out.parameters.path[0], out.parameters.path.at(-1)], [0, 1]);
    assert.deepEqual([out.parameters.station[0], out.parameters.station.at(-1)], [0, 1]);
    assert.equal(out.construction.units, "m");
  });

  test("follows a quarter cylinder as closely as the square of the spacing, in any direction and size", () => {
    // Six times the largest second difference of the controls bounds the second derivative by 2.76 R.
    // The controls are 1.737 R long, so a spacing h gives at least 1.737 R / h chords, and a chord
    // misses the cubic by at most 2.76 R (h / 1.737 R)^2 / 8 = 0.1144 h^2 / R.
    for (const radius of [1e-3, 1e3])
      for (const { turn, back } of TURNED_FRAMES)
        for (const share of [0.4, 0.1]) {
          const paths: IAutoMovieCubicBezierCurve64[] = [0, radius].map((y) => {
            const [a, b, c, d] = quarterArcSpan(radius, y).map(turn);
            return { ...path(y), spans: [[a!, b!, c!, d!]] };
          });
          const result = tessellate({ ...input, paths, resolutionMm: share * radius, maxVertices: 4096 });
          assert.ok(result.success);
          const { positions, indices } = result.value.mesh;
          const at = (i: number): AutoMovieVector3Tuple =>
            back([1000 * positions[3 * i]!, 1000 * positions[3 * i + 1]!, 1000 * positions[3 * i + 2]!]);
          for (let t: number = 0; t < indices!.length; t += 3)
            for (const [x, y, z] of sampleSimplex([at(indices![t]!), at(indices![t + 1]!), at(indices![t + 2]!)])) {
              const miss: number = Math.abs(AutoMovieGeometryMath.hypot(x, z) - radius);
              assert.ok(miss <= (0.1144 * share * share + 2.73e-4 + 1e-12) * radius, `${miss} of ${radius}`);
              assert.ok(y >= -1e-12 * radius && y <= (1 + 1e-12) * radius, `${y} of ${radius}`);
            }
        }
  });

  test("refuses unnamed grids, unmatched paths and missing budgets", () => {
    for (const [bad, message] of [
      [{ name: " " }, /Named grid and physical instance domain required/],
      [{ topologyDomain: " " }, /Named grid and physical instance domain required/],
      [{ stations: [0] }, /Corresponding station paths required/],
      [{ paths: [path(0)], stations: [0] }, /Corresponding station paths required/],
      [{ resolutionMm: 0 }, /Positive spacing and vertex budget required/],
      [{ maxVertices: 3 }, /Positive spacing and vertex budget required/],
      [{ stations: [1, 1] }, /Increasing station coordinates required/],
      [{ guides: [2] }, /Normalized guide coordinates required/],
      [{ guides: [-0.1] }, /Normalized guide coordinates required/],
      [{ stationSamples: [2] }, /Additional station samples must lie inside the supported chart/],
      [{ paths: [{ ...path(0), closed: true }, path(1)] }, /Open normalized millimetre cubic paths required/],
      [{ paths: [{ ...path(0), phaseUnit: "mm" }, path(1)] }, /Open normalized millimetre cubic paths required/],
    ] as [Partial<IAutoMovieCurveGrid64.IInput>, RegExp][])
      refuses(tessellate({ ...input, ...bad }), message);
  });

  test("refuses a periodic grid without a complete period", () => {
    const periodic: IAutoMovieCurveGrid64.IInput = { ...input, paths: [path(0), path(1), path(2)], stations: [0, 1, 2] };
    for (const period of [0, 2])
      refuses(tessellate({ ...periodic, period }), /Explicit complete station period required/);
    refuses(tessellate({ ...input, period: 3 }), /Corresponding station paths required/);
  });

  test("refuses sampling beyond the vertex budget", () => {
    refuses(tessellate({ ...input, resolutionMm: 0.001, maxVertices: 8 }), /exceeds vertex budget/);
  });

  test("omits triangles whose area overflows and leaves their normals empty", () => {
    const result = tessellate({ ...input, paths: [path(0, 1e200), path(1e200, 1e200)], resolutionMm: 1e200 });
    assert.ok(result.success);
    const large = result.value;
    assert.ok(large.counts.omittedZeroAreaTriangles > 0);
    assert.equal(large.mesh.indices!.length, 0);
    assert.ok(large.mesh.normals!.every((value: number): boolean => value === 0));
  });

  test("hoists station lookups and row polynomials across path samples on fine grids (NM3)", () => {
    let stationReads: number = 0;
    const rawStations: number[] = [0, 1, 2];
    const trackedStations: number[] = new Proxy(rawStations, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) stationReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    const gridInput: IAutoMovieCurveGrid64.IInput = {
      name: "fine-grid",
      topologyDomain: "fine-domain",
      stations: trackedStations,
      paths: [path(0), path(1), path(2)],
      resolutionMm: 0.25,
      guides: [0, 0.5, 1],
      maxVertices: 4096,
    };
    const result = tessellate(gridInput);
    assert.ok(result.success);
    const out = result.value;
    assert.ok(Math.abs(area(out.mesh.positions, out.mesh.indices!) - 6e-6) < 1e-16);
    assert.equal(out.boundaries.pathStart.positions.length, out.parameters.station.length);
    assert.equal(out.boundaries.stationFirst.positions.length, out.parameters.path.length);
    // Must read stations only during setup, not per boundary vertex (100+ reads before).
    assert.ok(
      stationReads <= 12,
      `expected <= 12 station array reads, got ${stationReads}`,
    );
  });
});

function refuses(result: ReturnType<typeof tessellate>, reason: RegExp): void {
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.match(result.errors[0]!.reason, reason);
}
