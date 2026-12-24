import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieSurfacePatch } from "../../geometry/surface/IAutoMovieSurfacePatch";
import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { readGeometryRefusal } from "../test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { layPatch } from "./layPatch";

type Point = AutoMovieVector3Tuple;
type Boundary = IAutoMovieSurfacePatch.IBoundarySegment[];

/** A closed boundary through points, its neighbour given by a normal field. */
function bound(
  points: Point[],
  normal?: (p: Point) => Point,
  curvature?: number,
): Boundary {
  return points.map((start, i) =>
    normal === undefined
      ? { start }
      : {
          start,
          neighbour: {
            normals: [normal(start), normal(points[(i + 1) % points.length]!)],
            ...(curvature === undefined
              ? {}
              : { curvatures: [curvature, curvature] as const }),
          },
        },
  );
}

/** Points round a circle, in the given direction. */
function round(count: number, at: (turn: number) => Point): Point[] {
  return Array.from({ length: count }, (_, k) => at((2 * Math.PI * k) / count));
}

/** End of a tube along `axis` whose patch lies towards the origin. */
function tubeEnd(axis: Point, up: Point, radius: number, at: number): Boundary {
  const side: Point = Vector.cross(axis, up);
  const centre: Point = Vector.scale(axis, at);
  return bound(
    round(32, (t) =>
      Vector.add(
        centre,
        Vector.add(
          Vector.scale(up, radius * Math.cos(t)),
          Vector.scale(side, -radius * Math.sin(t)),
        ),
      ),
    ),
    (p) => Vector.unit(Vector.sub(p, centre))!,
  );
}

function vertices(patch: IAutoMovieSurfacePatch.IPatch): Point[] {
  return Array.from({ length: patch.positions.length / 3 }, (_, v) => [
    patch.positions[3 * v]!,
    patch.positions[3 * v + 1]!,
    patch.positions[3 * v + 2]!,
  ]);
}

/** Euler characteristic, each inner edge used once each way. */
function characteristic(
  patch: IAutoMovieSurfacePatch.IPatch,
  rim: number,
): number {
  const edges: Set<string> = new Set();
  let open: number = 0;
  const { indices } = patch;
  for (let i: number = 0; i < indices.length; ++i) {
    const next: number = i % 3 === 2 ? i - 2 : i + 1;
    const key: string = `${indices[i]!},${indices[next]!}`;
    assert.ok(!edges.has(key), `directed edge ${key} is used twice`);
    edges.add(key);
  }
  for (const key of edges) {
    const [a, b] = key.split(",");
    if (!edges.has(`${b},${a}`)) ++open;
  }
  assert.equal(open, rim);
  return patch.positions.length / 3 - (edges.size + open) / 2 + indices.length / 3;
}

/**
 * A plane is a solution of the linear elements on any mesh. What is left is the
 * rounding of the solves, far below a nanometre for a patch of a metre.
 */
const FLAT: number = 1e-9;

describe("layPatch", () => {
  test("continues a plane as the plane", () => {
    const side: number = 0.2;
    const corners: Point[] = [
      [0, 0, 0],
      [side, 0, 0],
      [side, side, 0],
      [0, side, 0],
    ];
    const points: Point[] = corners.flatMap((corner, k) =>
      Array.from({ length: 8 }, (_, i) =>
        Vector.add(
          corner,
          Vector.scale(Vector.sub(corners[(k + 1) % 4]!, corner), i / 8),
        ),
      ),
    );
    const patch = requireGeometryValue(
      layPatch({
        boundaries: [bound(points, () => [0, 0, 1])],
        deviation: 1e-3,
        vertices: 4000,
      }),
    );
    for (const p of vertices(patch)) assert.ok(Math.abs(p[2]) < FLAT);
    assert.ok(patch.errors.tangent! < FLAT);
    assert.equal(patch.errors.curvature, null);
    assert.equal(characteristic(patch, points.length), 1);
    points.forEach((p, v) => assert.deepEqual(vertices(patch)[v], p));
  });

  test.each([0.3, 0.8])(
    "closes a hole %f radians wide in a ball of 0.1 m within 0.1 mm",
    (width) => {
      const patch = requireGeometryValue(
        layPatch({
          boundaries: [
            bound(
              round(48, (t) => [
                0.1 * Math.sin(width) * Math.cos(t),
                0.1 * Math.sin(width) * Math.sin(t),
                0.1 * Math.cos(width),
              ]),
              (p) => Vector.unit(p)!,
              -2 / 0.1,
            ),
          ],
          deviation: 1e-4,
          vertices: 3000,
        }),
      );
      // The ball is the one surface that fits, met to the deviation asked for.
      for (const p of vertices(patch))
        assert.ok(Math.abs(Vector.norm(p) - 0.1) < 1e-4);
      assert.ok(patch.errors.deviation! <= 1e-4);
      assert.notEqual(patch.errors.curvature, null);
    },
  );

  test("fills a gap in a tube with the tube from its tangents alone", () => {
    const normal = (p: Point): Point => Vector.unit([p[0], p[1], 0])!;
    const patch = requireGeometryValue(
      layPatch({
        boundaries: [
          bound(
            round(40, (t) => [0.05 * Math.cos(t), 0.05 * Math.sin(t), 0]),
            normal,
          ),
          bound(
            round(40, (t) => [0.05 * Math.cos(t), -0.05 * Math.sin(t), 0.1]),
            normal,
          ),
        ],
        deviation: 1e-4,
        vertices: 3000,
      }),
    );
    // Met to the deviation asked for.
    for (const p of vertices(patch))
      assert.ok(Math.abs(Math.hypot(p[0], p[1]) - 0.05) < 1e-4);
    assert.equal(characteristic(patch, 80), 0);
  });

  test("joins three branches without a neck and without an option for them", () => {
    const patch = requireGeometryValue(
      layPatch({
        boundaries: [0, 1, 2].map((k) => {
          const turn: number = (2 * Math.PI * k) / 3;
          return tubeEnd(
            [Math.cos(turn), Math.sin(turn), 0],
            [0, 0, 1],
            0.03,
            0.08,
          );
        }),
        deviation: 1e-3,
        vertices: 4000,
      }),
    );
    assert.ok(patch.errors.deviation! <= 1e-3);
    assert.equal(characteristic(patch, 96), -1);
    // Between the branches the surface is no thinner than they are, which would
    // be a neck, and bulges by less than half their radius of 0.03 m.
    const middle: Point = vertices(patch)
      .filter((p) => p[2] > 0)
      .reduce((a, b) =>
        Math.hypot(a[0], a[1]) < Math.hypot(b[0], b[1]) ? a : b,
      );
    assert.ok(middle[2] > 0.03 && middle[2] < 0.045);
  });

  test("meets a neighbour of which only the position is kept in a crease", () => {
    // The film of least area on a flat ring is the disc.
    const patch = requireGeometryValue(
      layPatch({
        boundaries: [
          bound(round(24, (t) => [Math.cos(t), Math.sin(t), 0])),
        ],
        deviation: 1e-2,
        vertices: 1000,
      }),
    );
    for (const p of vertices(patch)) assert.ok(Math.abs(p[2]) < FLAT);
    assert.equal(patch.errors.tangent, null);
  });

  test("reports what it reached when the vertices run out", () => {
    const { errors, positions } = requireGeometryValue(
      layPatch({
        boundaries: [
          tubeEnd([1, 0, 0], [0, 0, 1], 0.05, 0.12),
          tubeEnd([-1, 0, 0], [0, 0, 1], 0.05, 0.12),
          tubeEnd([0, 1, 0], [0, 0, 1], 0.05, 0.12),
        ],
        deviation: 1e-5,
        vertices: 600,
      }),
    );
    assert.ok(positions.length / 3 <= 600);
    assert.ok(errors.deviation === null || errors.deviation > 1e-5);
  });

  test("gives the last mesh where no surface stands between the boundaries", () => {
    // No film stands between two rings whose distance is over 1.33 radii.
    const near: Point[] = round(24, (t) => [Math.cos(t), Math.sin(t), 0]);
    const far: Point[] = round(24, (t) => [Math.cos(t), -Math.sin(t), 4]);
    const laid = layPatch({
      boundaries: [bound(near), bound(far)],
      deviation: 1e-2,
      vertices: 1000,
    });
    assert.ok(!laid.success);
    assert.match(laid.errors[0]!.reason, /does not settle/);
    assert.ok(laid.value !== null);
    assert.equal(laid.value.errors.deviation, null);
    assert.deepEqual(vertices(laid.value).slice(0, 48), [...near, ...far]);
    assert.equal(characteristic(laid.value, 48), 0);
    assert.ok(laid.value.positions.every((x) => Math.abs(x) < Infinity));
  });

  test("refuses what bounds no patch", () => {
    const ring: Point[] = round(12, (t) => [Math.cos(t), Math.sin(t), 0]);
    const lay = (boundaries: Boundary[], deviation: number): string =>
      readGeometryRefusal(layPatch({ boundaries, deviation, vertices: 1000 }));
    assert.match(lay([], 1e-2), /at least one boundary/);
    assert.match(lay([bound(ring.slice(0, 2))], 1e-2), /three segments/);
    assert.match(lay([bound(ring)], 0), /deviation of a patch is positive/);
  });
});
