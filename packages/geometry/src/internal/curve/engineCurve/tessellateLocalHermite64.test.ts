import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieLocalHermiteStream64,
} from "@automovie/interface";

import { AREA_QUADS } from "../../test/engine/AREA_QUADS";
import { contourStripOracle } from "../../test/engine/contourStripOracle";
import { sampleSimplex } from "../../test/engine/sampleSimplex";
import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
import { tessellateLocalHermite64 } from "./tessellateLocalHermite64";

/** The ruled sheet between two straight paths, from the first corner to the second and from the fourth to the third. */
const publishQuad = (corners: readonly Readonly<AutoMovieVector3Tuple>[]): IAutoMovieLocalHermiteStream64.IChunk => {
  const path = (name: string, from: Readonly<AutoMovieVector3Tuple>, to: Readonly<AutoMovieVector3Tuple>): IAutoMovieCubicBezierCurve64 => {
    const at = (k: number): AutoMovieVector3Tuple => [0, 1, 2].map((axis) => (from[axis]! * (3 - k) + to[axis]! * k) / 3) as AutoMovieVector3Tuple;
    return {
      type: "cubicBezier", name, closed: false, unit: "mm", phaseUnit: "normalized", phaseIntervals: [1],
      spans: [[[...from], at(1), at(2), [...to]]],
    };
  };
  const chunks = [...tessellateLocalHermite64({
    name: "quad",
    topologyDomain: "quad",
    stations: [0, 3],
    paths: [path("low", corners[0]!, corners[1]!), path("high", corners[3]!, corners[2]!)],
    toleranceMm: 10,
    maxCellsPerInterval: 1,
    maxVerticesPerChunk: 8,
    stationInterpolation: "ruled",
  })];
  assert.equal(chunks.length, 1);
  return chunks[0]!;
};

describe("tessellateLocalHermite64", () => {
  test("keeps every published face within its stated bound when the tolerance equals that bound", () => {
    // Paths x = a (9 s (1 - s) (1 - 2 s)) over z = 3 s, with a = 1, 0 and -1 at y = 0, 3 and 6. The ruled
    // sheet between them is x = (1 - y / 3) times the first path.
    const bulge = (s: number): number => 9 * s * (1 - s) * (1 - 2 * s);
    for (const size of [1e-3, 1e3])
      for (const { turn, back } of TURNED_FRAMES) {
        const path = (y: number): IAutoMovieCubicBezierCurve64 => {
          const at = (x: number, z: number): AutoMovieVector3Tuple => turn([size * (1 - y / 3) * x, size * y, size * z]);
          return {
            type: "cubicBezier", name: `y-${y}`, closed: false, unit: "mm", phaseUnit: "normalized", phaseIntervals: [1],
            spans: [[at(0, 0), at(3, 1), at(-3, 2), at(0, 3)]],
          };
        };
        const publish = (toleranceMm: number): IAutoMovieLocalHermiteStream64.IChunk[] => {
          const chunks = [...tessellateLocalHermite64({
            name: "sheet",
            topologyDomain: "sheet",
            stations: [0, 3 * size, 6 * size],
            paths: [path(0), path(3), path(6)],
            toleranceMm,
            maxCellsPerInterval: 4096,
            maxVerticesPerChunk: 100_000,
            stationInterpolation: "ruled",
          })];
          assert.equal(chunks.length, 2);
          return chunks;
        };
        const boundOf = (chunks: readonly IAutoMovieLocalHermiteStream64.IChunk[]): number =>
          Math.max(...chunks.map((chunk) => chunk.counts.maxErrorBoundMm));
        const limit: number = boundOf(publish(0.05 * size));
        assert.ok(limit > 0);
        const chunks = publish(limit);
        assert.equal(boundOf(chunks), limit);
        // Faces of the second interval use vertices of the first one at the station between them.
        const positions: number[] = chunks.flatMap((chunk) => chunk.positions);
        const corner = (index: number): AutoMovieVector3Tuple =>
          back([0, 1, 2].map((axis) => 1000 * positions[3 * index + axis]!) as AutoMovieVector3Tuple);
        let covered: number = 0;
        for (const { indices } of chunks)
          for (let face: number = 0; face < indices.length; face += 3) {
            const [a, b, c] = [0, 1, 2].map((k) => corner(indices[face + k]!)) as contourStripOracle.Triangle;
            covered += Math.abs((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1])) / 2;
            for (const [x, y, z] of sampleSimplex([a, b, c])) {
              const exact: number = size * (1 - y / (3 * size)) * bulge(z / (3 * size));
              assert.ok(Math.abs(x - exact) <= limit + 1e-12 * size, `${x} at ${y}, ${z}`);
            }
          }
        // The faces cover the 6 by 3 sheet of y and z.
        assert.ok(Math.abs(covered - 18 * size * size) <= 1e-9 * size * size, `${covered}`);
      }
  });

  test("omits exactly the faces whose published corners are collinear", () => {
    const minute = publishQuad(AREA_QUADS.minute);
    assert.deepEqual([minute.counts.triangles, minute.counts.omittedZeroAreaTriangles], [2, 0]);
    const collinear = publishQuad(AREA_QUADS.collinear);
    assert.deepEqual([collinear.counts.triangles, collinear.counts.omittedZeroAreaTriangles], [0, 2]);
    // A rounded area would decide both the other way.
    const area = ({ positions }: IAutoMovieLocalHermiteStream64.IChunk): number => {
      const corner = (k: number): AutoMovieVector3Tuple => [positions[3 * k]!, positions[3 * k + 1]!, positions[3 * k + 2]!];
      return Math.hypot(...contourStripOracle.normal([corner(0), corner(1), corner(2)]));
    };
    assert.equal(area(minute), 0);
    assert.ok(area(collinear) > 0);
  });

  test("leaves a normal unresolved when its length overflows, and keeps the faces", () => {
    // The two rates are 3 * 2^532 and 2^532, whose cross product exceeds binary64.
    const side: number = 3 * 2 ** 532;
    const { counts, normals } = publishQuad([[0, 0, 0], [side, 0, 0], [side, side, 0], [0, side, 0]]);
    assert.deepEqual([counts.vertices, counts.unresolvedVertexNormals, counts.triangles, counts.omittedZeroAreaTriangles], [4, 4, 2, 0]);
    assert.ok(normals.every((value) => value === 0));
  });

  test("hoists station widths and flattens cell grids instead of re-differentiating per vertex (NM14)", () => {
    const curved = (y: number, bump: number): AutoMovieCubicBezierControls3 => [
      [bump, y, 0],
      [3 + bump, y, 1],
      [-3 + bump, y, 2],
      [bump, y, 3],
    ];
    const makePath = (y: number, bump: number): IAutoMovieCubicBezierCurve64 => ({
      type: "cubicBezier",
      name: `p-${y}`,
      closed: false,
      unit: "mm",
      phaseUnit: "normalized",
      phaseIntervals: [1],
      spans: [curved(y, bump)],
    });
    let stationReads: number = 0;
    const stations = new Proxy([0, 1.5, 3], {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) stationReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    const input: IAutoMovieLocalHermiteStream64.IInput = {
      name: "sheet",
      topologyDomain: "sheet-domain",
      stations,
      paths: [makePath(0, 0), makePath(1.5, 3), makePath(3, 0)],
      toleranceMm: 0.25,
      maxCellsPerInterval: 256,
      maxVerticesPerChunk: 512,
      stationInterpolation: "quadratic",
    };
    const stream = tessellateLocalHermite64(input);
    let next = stream.next();
    let totalTriangles: number = 0;
    while (!next.done) {
      totalTriangles += next.value.counts.triangles;
      for (let i: number = 0; i < next.value.normals.length; i += 3) {
        const len: number = Math.hypot(
          next.value.normals[i]!,
          next.value.normals[i + 1]!,
          next.value.normals[i + 2]!,
        );
        assert.ok(Math.abs(len - 1) <= 1e-12, `normal length ${len}`);
      }
      next = stream.next();
    }
    assert.ok(totalTriangles >= 32, `expected >= 32 triangles, got ${totalTriangles}`);
    assert.ok(next.value.vertices >= 25);
    assert.ok(
      stationReads <= 16,
      `expected <= 16 station reads (hoisted per interval, not per vertex), got ${stationReads}`,
    );
  });
});
