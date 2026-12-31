import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  exactTriangleWitness,
  projectTrianglePoint,
  withinSurfaceRadius,
  writeTriangleProjection,
} from "../../operations/AutoMovieGeometryTriangleGeometryOperations";
import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { countLeastUnits } from "../test/engine/countLeastUnits";
import { exactTriangleSquareOracle } from "../test/engine/exactTriangleSquareOracle";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import type { INearestSurfacePoint } from "./INearestSurfacePoint";
import { prepareNearestSurfacePoint } from "./prepareNearestSurfacePoint";

interface ISurface {
  positions: number[];
  indices: number[];
}

function grid(
  across: number,
  along: number,
  place: (u: number, v: number) => AutoMovieVector3Tuple,
): ISurface {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let j: number = 0; j <= along; ++j)
    for (let i: number = 0; i <= across; ++i) {
      positions.push(...place(i / across, j / along));
      if (i === across || j === along) continue;
      const at: number = j * (across + 1) + i;
      const next: number = at + across + 1;
      indices.push(at, at + 1, next + 1, at, next + 1, next);
    }
  return { positions, indices };
}

const TURN: number = 2 * Math.PI;

/** An open sheet with a wave, a tube open at both ends and a ball. */
const SURFACES: Readonly<Record<string, ISurface>> = {
  sheet: grid(9, 7, (u: number, v: number): AutoMovieVector3Tuple => [
    u,
    0.2 * Math.sin(5 * u + 3 * v),
    v,
  ]),
  tube: grid(16, 5, (u: number, v: number): AutoMovieVector3Tuple => [
    Math.cos(TURN * u),
    2 * v,
    Math.sin(TURN * u),
  ]),
  ball: grid(16, 9, (u: number, v: number): AutoMovieVector3Tuple => [
    Math.sin(Math.PI * v) * Math.cos(TURN * u),
    -Math.cos(Math.PI * v),
    Math.sin(Math.PI * v) * Math.sin(TURN * u),
  ]),
};

const POINTS: readonly AutoMovieVector3Tuple[] = Array.from(
  { length: 40 },
  (_: unknown, i: number): AutoMovieVector3Tuple => [
    1.7 * Math.sin(3.1 * i),
    1.7 * Math.sin(5.3 * i + 1),
    1.7 * Math.sin(7.7 * i + 2),
  ],
);

describe("prepareNearestSurfacePoint", (): void => {
  test("checks strict and inclusive packed radii against the unrounded plane residual", () => {
    const m = 1e16;
    const corners = Float64Array.of(-m, -m, 0, m, -m, 0, 0, m, 0);
    const values: number[] = [];
    const integers: bigint[] = [];
    const out = new Float64Array(3);
    for (const [x, y] of [[1, 0], [50, 70]] as const) {
      const witness = exactTriangleWitness(corners, 0, 3, 6, x, y, 1, values, integers);
      assert.equal(witness.residual, witness.denominator);
      assert.equal(withinSurfaceRadius(witness, 1 - Number.EPSILON / 2), false);
      assert.equal(withinSurfaceRadius(witness, 1), true);
      assert.equal(withinSurfaceRadius(witness, 1, false), false);
      assert.equal(withinSurfaceRadius(witness, 1 + Number.EPSILON, false), true);
      assert.equal(writeTriangleProjection(witness, integers, out), 1);
      assert.deepEqual([...out], [x, y, 0]);
    }
  });

  test("reads an exact selected triangle at a packed offset without changing adjacent slots", () => {
    const m: number = 1e16;
    const corners: Float64Array = Float64Array.of(7, 8, -m, -m, 0, m, -m, 0, 0, m, 0);
    const out: Float64Array = Float64Array.of(0, 0, 0, 9);
    assert.equal(projectTrianglePoint(corners, 2, 0.1, 0.2, 1, out), 1);
    assert.deepEqual(Array.from(out), [0.1, 0.2, 0, 9]);
  });

  test("rounds the projected point before losing cancelling barycentric terms", () => {
    const m: number = 1e16;
    const find = prepareNearestSurfacePoint([-m, -m, 0, m, -m, 0, 0, m, 0], [0, 1, 2]);
    const hit = find([0.1, 0.2, 1])!;
    assert.equal(hit.distance, 1);
    assert.deepEqual(hit.point, [0.1, 0.2, 0]);
  });

  test("keeps a projected point on the greatest finite coordinate plane", () => {
    const m: number = Number.MAX_VALUE;
    const find = prepareNearestSurfacePoint([m, 0, 0, m, 1, 0, m, 0, 1], [0, 1, 2]);
    const point: number[] = [m, 0.05, 0.05];
    assert.deepEqual(find(point, { within: 0 })!.point, point);
  });

  test("keeps facing and the inclusive radius across triangle scales", () => {
    for (const t of [1, 1e-200, 1e200]) {
      const find = prepareNearestSurfacePoint([0, 0, 0, t, 0, 0, 0, t, 0], [0, 1, 2]);
      const hit = (normal: number[], cosine: number) =>
        find([0, 0, t], { within: t, facing: { normal, cosine } })?.distance;
      assert.equal(find([0, 0, t], { within: t })?.distance, t);
      assert.equal(hit([0, 0, 1], 0), t);
      assert.equal(hit([0, 0, 1], 1), t);
      assert.equal(hit([0, 0, -1], 0), undefined);
      for (const cosine of [-Number.MIN_VALUE, -0, 0, Number.MIN_VALUE])
        assert.equal(hit([1, 0, 0], cosine), cosine > 0 ? undefined : t);
    }
  });

  test("distinguishes a cancelling facing determinant from a flat face", () => {
    const e: number = Number.EPSILON;
    const facing = { normal: [0, 0, -1], cosine: 1 };
    // (1 + e)(1 - e) - 1 is negative even when the product rounds to one.
    const find = prepareNearestSurfacePoint([0, 0, 0, 1 + e, 1, 0, 1, 1 - e, 0], [0, 1, 2]);
    assert.equal(find([0, 0, 1], { facing })?.distance, 1);
    const flat = prepareNearestSurfacePoint([0, 0, 0, 1, 1, 0, 2, 2, 0], [0, 1, 2]);
    assert.equal(flat([0, 0, 1], { facing: { ...facing, cosine: -1 } }), null);
  });

  test("keeps a hard radius inclusive when squared distances lose the decision", () => {
    const find = prepareNearestSurfacePoint([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2]);
    for (const within of [1e-200, 1e200, 1]) {
      for (const [x, y] of [[0, 0], [0.5, 0], [0.25, 0.25]] as const) {
        assert.equal(find([x, y, 2 * within], { within }), null);
        assert.equal(find([x, y, within], { within })?.distance, within);
        assert.equal(find([x, y, within / 2], { within })?.distance, within / 2);
      }
    }
    assert.equal(find([-1, -1 / 134217728, 0], { within: 1 }), null);
    assert.equal(find([0.5, -1, 1 / 134217728], { within: 1 }), null);
  });

  test.each(Object.entries(SURFACES))("finds on a %s the point that a look at every triangle finds", (_: string, { positions, indices }: ISurface): void => {
    const find: ReturnType<typeof prepareNearestSurfacePoint> =
      prepareNearestSurfacePoint(positions, indices);
    const weights: Float64Array = new Float64Array(3);
    for (const point of POINTS) {
      let least: number = Infinity;
      for (let t: number = 0; t < indices.length; t += 3) {
        const [a, b, c]: AutoMovieVector3Tuple[] = [0, 1, 2].map(
          (k: number): AutoMovieVector3Tuple =>
            positions.slice(
              3 * indices[t + k]!,
              3 * indices[t + k]! + 3,
            ) as AutoMovieVector3Tuple,
        );
        least = Math.min(
          least,
          closestPointOnTriangle(...point, ...a!, ...b!, ...c!, weights),
        );
      }
      const found: INearestSurfacePoint = find(point)!;
      assert.ok(Math.abs(found.distance - Math.sqrt(least)) < 1e-12);
      assert.ok(
        Math.abs(
          found.distance -
          Math.hypot(...found.point.map((x: number, k: number): number => x - point[k]!)),
        ) < 1e-12,
      );
      const total: number = found.weights.reduce(
        (sum: number, w: number): number => sum + w,
        0,
      );
      assert.ok(Math.abs(total - 1) < 1e-12);
      assert.equal(find(point, { within: 0.99 * found.distance }), null);
      assert.equal(
        find(point, { within: 1.01 * found.distance })!.triangle,
        found.triangle,
      );
    }
  });

  test("passes over nearer triangles that turn away", (): void => {
    // Two sheets one apart, the upper facing down and the lower facing up.
    const positions: number[] = [0, 1].flatMap((height: number): number[] => [
      -3, -3, height, 3, -3, height, 3, 3, height, -3, 3, height,
    ]);
    const find: ReturnType<typeof prepareNearestSurfacePoint> =
      prepareNearestSurfacePoint(
        positions,
        [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6],
      );
    const far = (
      normal: AutoMovieVector3Tuple,
      cosine: number,
      within?: number,
    ): number | undefined =>
      find([0.5, 0.25, 0.75], { within, facing: { normal, cosine } })?.distance;
    assert.equal(find([0.5, 0.25, 0.75])!.distance, 0.25);
    assert.equal(far([0, 0, 1], 0), 0.75);
    assert.equal(far([0, 0, -1], 0), 0.25);
    // The reach counts the facing sheet alone, and the cosine bounds it.
    assert.equal(far([0, 0, 1], 0, 0.5), undefined);
    assert.equal(far([0.8, 0, 0.6], 0.5), 0.75);
    assert.equal(far([0.8, 0, 0.6], 0.7), undefined);
  });

  test("takes the first of equally near triangles and nothing from no surface", (): void => {
    // Both triangles share the edge over the middle.
    const find: ReturnType<typeof prepareNearestSurfacePoint> =
      prepareNearestSurfacePoint(
        [0, -1, 0, 0, 1, 0, 1, 0, 0, -1, 0, 0],
        [0, 1, 3, 1, 0, 2],
      );
    assert.equal(find([0, 0, 1])!.triangle, 0);
    assert.equal(prepareNearestSurfacePoint([], [])([0, 0, 0]), null);
  });
});

/** Assert that the exact least distance lies within the error of the found one. */
function holdsExact(
  hit: INearestSurfacePoint,
  point: readonly number[],
  { positions, indices }: ISurface,
  label: string,
): void {
  const distance: bigint = countLeastUnits(hit.distance);
  const error: bigint = countLeastUnits(hit.error);
  const low: bigint = distance > error ? distance - error : 0n;
  const high: bigint = distance + error;
  let reached: boolean = false;
  for (let t: number = 0; t < indices.length; t += 3) {
    const { numerator, denominator } = exactTriangleSquareOracle(point, [0, 1, 2].map((k) =>
      positions.slice(3 * indices[t + k]!, 3 * indices[t + k]! + 3)));
    assert.ok(numerator >= low * low * denominator, `${label}: ${t / 3} is nearer`);
    if (numerator <= high * high * denominator) reached = true;
  }
  assert.ok(reached, `${label}: no triangle is that near`);
}

test("the error holds the exact distance on every feature, for slivers, far origins and every size", () => {
  const shapes: Readonly<Record<string, number[][]>> = {
    skew: [[0.3, -0.7, 1.1], [1.9, 0.4, 0.2], [-0.6, 1.3, 2.4]],
    sliver: [[0.1, 0.2, 0.3], [1.1, 0.4, 0.5], [0.6, 0.3 + 2 ** -30, 0.4]],
  };
  // Shares of the corners and a height off the face, in the unit of its normal.
  const places: readonly (readonly [number, number, number, number])[] = [
    [0.2, 0.3, 0.5, 0.7], [0.2, 0.3, 0.5, 1e-9], [0.4, 0.6, 0, 0.5], [0.4, 0.8, -0.2, 0.3],
    [1, 0, 0, 0.9], [1.4, -0.2, -0.2, 0.1], [-0.3, -0.4, 1.7, 0.2], [0.2, 0.3, 0.5, 0],
  ];
  for (const [name, corners] of Object.entries(shapes))
    for (const [exponent, far] of [[0, 0], [0, 1e6], [-40, 0], [-300, 0], [300, 0]] as const) {
      const size: number = powerOfTwo(exponent);
      const surface: ISurface = {
        positions: corners.flat().map((value) => (value + far) * size), indices: [0, 1, 2],
      };
      const find = prepareNearestSurfacePoint(surface.positions, surface.indices);
      const [a, b, c] = corners as [number[], number[], number[]];
      const normal: number[] = [0, 1, 2].map((k) => {
        const [i, j] = [(k + 1) % 3, (k + 2) % 3];
        return (b[i]! - a[i]!) * (c[j]! - a[j]!) - (b[j]! - a[j]!) * (c[i]! - a[i]!);
      });
      const length: number = Math.sqrt(normal.reduce((sum, value) => sum + value * value, 0));
      for (const [u, v, w, height] of places) {
        const point: number[] = [0, 1, 2].map((k) =>
          (u * a[k]! + v * b[k]! + w * c[k]! + height * normal[k]! / length + far) * size);
        const label: string = `${name} 2^${exponent} ${far} ${u} ${v} ${w} ${height}`;
        const hit: INearestSurfacePoint = find(point)!;
        holdsExact(hit, point, surface, label);
        // Off a face of ordinary shape the bound is a small share of the size too.
        if (name === "skew" && height >= 0.1) assert.ok(hit.error <= 1e-9 * size, `${label}: ${hit.error}`);
      }
    }
});

test("the error holds the least exact distance over a whole surface", () => {
  const find = prepareNearestSurfacePoint(SURFACES.sheet!.positions, SURFACES.sheet!.indices);
  for (const point of POINTS.slice(0, 12)) holdsExact(find(point)!, point, SURFACES.sheet!, String(point));
});

test("shares are the rounded exact ones on an edge and where the square overflows", () => {
  const find = prepareNearestSurfacePoint([0, 0, 0, 49, 0, 0, 0, 49, 0], [0, 1, 2]);
  const edge = find([1, 0, 5])!;
  assert.deepEqual(edge.weights, [48 / 49, 1 / 49, 0]);
  assert.deepEqual([edge.distance, edge.error, edge.point], [5, 0, [1, 0, 0]]);
  const corner = find([-3, -4, 0])!;
  assert.deepEqual([corner.weights, corner.distance], [[1, 0, 0], 5]);
  const far = find([1, 2, 1e200])!;
  assert.deepEqual(far.weights, [46 / 49, 1 / 49, 2 / 49]);
  assert.deepEqual([far.distance, far.error, far.point], [1e200, 0, [1, 2, 0]]);
});

test("a search that stops at enough never claims more, and one just past it always does", () => {
  const { positions, indices } = SURFACES.ball!;
  const find = prepareNearestSurfacePoint(positions, indices);
  for (const point of POINTS) {
    const least: INearestSurfacePoint = find(point)!;
    for (const share of [0.5, 1.001, 2, 10]) {
      const enough: number = share * least.distance;
      const hit: INearestSurfacePoint = find(point, { enough })!;
      // The query before this one has asked elsewhere and must not matter.
      assert.deepEqual(hit, prepareNearestSurfacePoint(positions, indices)(point, { enough }));
      if (share < 1) {
        assert.ok(hit.distance + hit.error > enough);
        holdsExact(hit, point, SURFACES.ball!, `${point}`);
      } else assert.ok(hit.distance + hit.error <= enough, `${hit.distance} ${hit.error} ${enough}`);
    }
  }
  const flat = prepareNearestSurfacePoint([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2]);
  for (const enough of [0.3, 1e-200, 1e200]) {
    const at = flat([0.25, 0.25, enough], { enough })!;
    assert.deepEqual([at.distance, at.error], [enough, 0]);
    const past = flat([0.25, 0.25, adjacentFloat64(enough, true)], { enough })!;
    assert.ok(past.distance + past.error > enough);
  }
});

test("the previous witness yields to an earlier tie, a new facing limit and a changed surface", () => {
  const vertices = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 1, 2, 1, 0, 2];
  const indices = [0, 1, 2, 3, 4, 5];
  const read = prepareNearestSurfacePoint(vertices, indices);
  assert.equal(read([0.25, 0.25, 2])?.triangle, 1);
  const target = [0.25, 0.25, 0.5];
  const cold = prepareNearestSurfacePoint(vertices, indices);
  assert.deepEqual(read(target, { enough: 1.5 }), cold(target, { enough: 1.5 }));
  assert.equal(read([0.25, 0.25, 2])?.triangle, 1);
  assert.equal(read([0.25, 0.25, 1])?.triangle, 0);
  assert.equal(read([0.25, 0.25, 0], { facing: { normal: [0, 0, -1], cosine: 1 } })?.triangle, 1);
  assert.equal(read([0.25, 0.25, 3], { within: 0.5 }), null);
  vertices[2] = 4;
  vertices[5] = 4;
  vertices[8] = 4;
  assert.equal(prepareNearestSurfacePoint(vertices, indices)([0.25, 0.25, 0])?.distance, 2);
  assert.equal(read([0.25, 0.25, 0])?.distance, 0);
});
