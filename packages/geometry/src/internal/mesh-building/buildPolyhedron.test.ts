import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import { buildPolyhedron } from "./buildPolyhedron";

const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

// The unit cube's faces, each counter-clockwise seen from outside.
const CUBE: IAutoMovieVector3[][] = [
  [v(0, 0, 0), v(0, 1, 0), v(1, 1, 0), v(1, 0, 0)],
  [v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)],
  [v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1)],
  [v(0, 1, 0), v(0, 1, 1), v(1, 1, 1), v(1, 1, 0)],
  [v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0)],
  [v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), v(1, 0, 1)],
];

// Signed volume; positive when every triangle winds counter-clockwise from outside.
function signedVolume(positions: ArrayLike<number>, indices: ArrayLike<number>): number {
  const p = (i: number): number[] => [positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!];
  let six: number = 0;
  for (let t: number = 0; t < indices.length; t += 3) {
    const [a, b, c] = [p(indices[t]!), p(indices[t + 1]!), p(indices[t + 2]!)];
    six += a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
  }
  return six / 6;
}

describe("buildPolyhedron", (): void => {
  test("rejects overflow from finite edges", () => {
    assert.throws(() => buildPolyhedron([[
      v(0, 0, 0), v(1e200, 0, 0), v(0, 1e200, 0),
    ]]), /representable normal/);
  });

  test("fans each face with its own flat normal and a metre texture chart", (): void => {
    const mesh: IAutoMovieMesh = buildPolyhedron(CUBE);
    assert.equal(mesh.positions.length, 24 * 3);
    assert.deepEqual(mesh.indices!.slice(0, 6), [0, 1, 2, 0, 2, 3]);
    assert.equal(mesh.indices!.length, 36);
    assert.ok(Math.abs(signedVolume(mesh.positions, mesh.indices!) - 1) < 1e-12);
    const expected: number[][] = [[0, 0, -1], [0, 0, 1], [0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0]];
    assert.equal(mesh.positions.some((x: number): boolean => Object.is(x, -0)), false);
    assert.equal(mesh.normals!.some((x: number): boolean => Object.is(x, -0)), false);
    assert.equal(mesh.uvs!.some((x: number): boolean => Object.is(x, -0)), false);
    expected.forEach((normal: number[], face: number): void => {
      for (let corner: number = 0; corner < 4; ++corner)
        assert.deepEqual(mesh.normals!.slice(12 * face + 3 * corner, 12 * face + 3 * corner + 3), normal, `face ${face}`);
      // Adjacent corners one metre apart are one unit apart in the chart.
      const uv = (corner: number): number[] => Array.from(mesh.uvs!.slice(8 * face + 2 * corner, 8 * face + 2 * corner + 2));
      for (let corner: number = 0; corner < 4; ++corner) {
        const [a, b] = [uv(corner), uv((corner + 1) % 4)];
        assert.ok(Math.abs(Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!) - 1) < 1e-12, `face ${face} edge ${corner}`);
      }
    });
  });

  test("keeps a turned and moved face at any size, and refuses one bent by a millionth", (): void => {
    // Regular heptagons under three nested turns, 100 of their radii away.
    for (const size of [1e-6, 1, 1e6]) {
      const ring = (bend: number): IAutoMovieVector3[] =>
        Array.from({ length: 7 }, (_: unknown, k: number): IAutoMovieVector3 => {
          let [x, y, z] = [Math.cos((2 * Math.PI * k) / 7), Math.sin((2 * Math.PI * k) / 7), k === 3 ? bend : 0];
          for (const angle of [0.3, 1.1, 2.7]) {
            const [c, s] = [Math.cos(angle), Math.sin(angle)];
            [x, y, z] = [y * c - z * s, y * s + z * c, x + 33];
          }
          return v(x * size, y * size, z * size);
        });
      assert.equal(buildPolyhedron([ring(0)]).indices!.length, 15, `${size}`);
      assert.throws(() => buildPolyhedron([ring(1e-6)]), /face\[0\] is not planar$/, `${size}`);
    }
  });

  test("refuses no face, a degenerate, non-planar, concave or self-winding face", (): void => {
    assert.throws(() => buildPolyhedron([]), /^Error: polyhedron needs at least one face$/);
    assert.throws(() => buildPolyhedron([[v(0, 0, 0), v(1, 0, 0)]]), /^Error: polyhedron face\[0\] needs at least three corners$/);
    assert.throws(() => buildPolyhedron([CUBE[0]!, [v(0, 0, 0), v(1, 0, 0), v(2, 0, 0)]]), /^Error: polyhedron face\[1\] encloses no area$/);
    assert.throws(() => buildPolyhedron([[v(0, 0, 0), v(1, 0, 0), v(1, 1, 0.1), v(0, 1, 0)]]), /^Error: polyhedron face\[0\] is not planar$/);
    // A dart turns right at its fourth corner.
    assert.throws(() => buildPolyhedron([[v(0, 0, 0), v(2, 1, 0), v(0, 2, 0), v(0.5, 1, 0)]]), /^Error: polyhedron face\[0\] must be convex$/);
    // A pentagram turns left at every corner but twice around in all.
    const star: IAutoMovieVector3[] = [0, 1, 2, 3, 4].map((k: number): IAutoMovieVector3 => {
      const angle: number = Math.PI / 2 + (k * 4 * Math.PI) / 5;
      return v(Math.cos(angle), Math.sin(angle), 0);
    });
    assert.throws(() => buildPolyhedron([star]), /^Error: polyhedron face\[0\] must be convex$/);
  });

  test("checks convexity winding algebraically and carries edge lengths without recomputing them twice", (): void => {
    const trig: Float64Array = new Float64Array(2);
    const ngon: IAutoMovieVector3[] = Array.from({ length: 16 }, (_, k) => {
      writeSineCosine((2 * Math.PI * k) / 16, trig, 0);
      return v(trig[1]!, trig[0]!, 0);
    });
    const origSqrt: (x: number) => number = Math.sqrt;
    let sqrtCalls: number = 0;
    Math.sqrt = (x: number): number => {
      ++sqrtCalls;
      return origSqrt(x);
    };
    let mesh: IAutoMovieMesh;
    try {
      mesh = buildPolyhedron([ngon]);
    } finally {
      Math.sqrt = origSqrt;
    }
    assert.equal(mesh.indices!.length, 14 * 3);
    // Old code computed length(incoming) + length(outgoing) twice per corner + planarity Math.sqrt(3) per corner (~70+ sqrts).
    assert.ok(sqrtCalls <= 40, `expected <= 40 Math.sqrt calls for 16-gon face, got ${sqrtCalls}`);
  });
});
