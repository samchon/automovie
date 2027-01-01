import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64 } from "../../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../../binary64/binary64Operations/sinBinary64";
import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";

function canonicalPlanes(
  faces: readonly { readonly normal: IAutoMovieVector3; readonly offset: number }[],
): readonly (readonly [number, number, number, number])[] {
  return faces
    .map(({ normal, offset }) => [normal.x, normal.y, normal.z, offset] as const)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
}

function assertPlaneSetClose(
  actual: readonly (readonly [number, number, number, number])[],
  expected: readonly (readonly [number, number, number, number])[],
  tol: number = 1e-11,
): void {
  assert.equal(actual.length, expected.length);
  for (let i: number = 0; i < actual.length; ++i) {
    for (let k: number = 0; k < 4; ++k) {
      assert.ok(
        Math.abs(actual[i]![k]! - expected[i]![k]!) <= tol,
        `plane ${i}[${k}]: ${actual[i]![k]} vs ${expected[i]![k]}`,
      );
    }
  }
}

describe("buildPhysicalHullFaces", () => {
  const cube = [0, 1].flatMap((x: number) =>
    [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
  );
  const inside = { x: 0.5, y: 0.5, z: 0.25 };
  const counterClockwise = (face: IAutoMoviePhysicalHullFaces.IFace): boolean => {
    const [a, b, c] = face.loop;
    const u = { x: b!.x - a!.x, y: b!.y - a!.y, z: b!.z - a!.z };
    const v = { x: c!.x - b!.x, y: c!.y - b!.y, z: c!.z - b!.z };
    const n = {
      x: u.y * v.z - u.z * v.y,
      y: u.z * v.x - u.x * v.z,
      z: u.x * v.y - u.y * v.x,
    };
    return n.x * face.normal.x + n.y * face.normal.y + n.z * face.normal.z > 0;
  };

  test("finds a cube's six square faces, counter clockwise from outside", () => {
    const hull = buildPhysicalHullFaces([...cube, inside]);
    assert.equal(hull.faces.length, 6);
    for (const face of hull.faces) {
      assert.equal(face.loop.length, 4);
      assert.ok(counterClockwise(face));
      const along = Math.abs(face.normal.x) + Math.abs(face.normal.y) + Math.abs(face.normal.z);
      assert.ok(Math.abs(along - 1) < 1e-12);
      for (const vertex of face.loop)
        assert.ok(
          Math.abs(
            face.normal.x * vertex.x + face.normal.y * vertex.y + face.normal.z * vertex.z - face.offset,
          ) < 1e-12,
        );
    }
    assert.equal(hull.edges?.length, 12);
  });

  test("summarizes the vertices, sphere and burial depth", () => {
    const hull = buildPhysicalHullFaces([...cube, inside]);
    assert.equal(hull.vertices.length, 8);
    assert.ok(!hull.vertices.includes(inside));
    assert.deepEqual(hull.centre, { x: 0.5, y: 0.5, z: 0.5 });
    assert.ok(Math.abs(hull.radius - Math.sqrt(3) / 2) < 1e-12);
    assert.ok(Math.abs(hull.depth - 0.5) < 1e-12);
    assert.ok(Math.abs(hull.buried - 0.25) < 1e-12);
    assert.equal(hull.tolerance, 1e-12);
  });

  test("merges a flat ring of coplanar points into one face", () => {
    const ring = Array.from({ length: 8 }, (_: unknown, k: number) => ({
      x: Math.cos((k * Math.PI) / 4),
      y: Math.sin((k * Math.PI) / 4),
    }));
    const hull = buildPhysicalHullFaces([
      ...ring.map(({ x, y }) => ({ x, y, z: 0 })),
      ...ring.map(({ x, y }) => ({ x, y, z: 1 })),
    ]);
    assert.equal(hull.faces.length, 10);
    assert.equal(hull.faces.filter((face) => face.loop.length === 8).length, 2);
  });

  test("derives the four- versus five-face transition from diameter sqrt(2) and inner doubled area sqrt(3) s^2", () => {
    // For e_i and s*e_i, exact D = sqrt(2), tol = 1e-12, inner doubled area = sqrt(3)*s^2.
    const sCrit: number = Math.sqrt((1e-12 * Math.SQRT2) / Math.sqrt(3));
    const cases: readonly [number, number][] = [
      [9.5e-7, 5],
      [sCrit * (1 + 1e-4), 5],
      [sCrit * (1 - 1e-4), 4],
      [8.5e-7, 4],
    ];
    for (const [s, expectedFaces] of cases) {
      const points: readonly IAutoMovieVector3[] = [
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        { x: s, y: 0, z: 0 },
        { x: 0, y: s, z: 0 },
        { x: 0, y: 0, z: s },
      ];
      const hull = buildPhysicalHullFaces(points);
      assert.equal(hull.faces.length, expectedFaces, `s=${s}`);
      const diagonal: number = 1 / Math.sqrt(3);
      const expectedPlanes: (readonly [number, number, number, number])[] = [
        [-1, 0, 0, 0],
        [0, -1, 0, 0],
        [0, 0, -1, 0],
        [diagonal, diagonal, diagonal, diagonal],
      ];
      if (expectedFaces === 5) expectedPlanes.push([-diagonal, -diagonal, -diagonal, -s * diagonal]);
      assertPlaneSetClose(canonicalPlanes(hull.faces), canonicalPlanes(
        expectedPlanes.map(([x, y, z, offset]) => ({ normal: { x, y, z }, offset })),
      ), 1e-12);
      // Outward supporting planes: counter-clockwise from outside, unit normals, every input contained.
      for (const face of hull.faces) {
        assert.ok(counterClockwise(face));
        assert.ok(Math.abs(Math.hypot(face.normal.x, face.normal.y, face.normal.z) - 1) <= 1e-12);
        for (const p of points) {
          const signed: number =
            face.normal.x * p.x + face.normal.y * p.y + face.normal.z * p.z - face.offset;
          assert.ok(signed <= hull.tolerance);
        }
        // Every loop vertex is one of the input points and lies on this face's plane.
        assert.ok(face.loop.length >= 3);
        for (const corner of face.loop) {
          assert.ok(points.some((p) => p.x === corner.x && p.y === corner.y && p.z === corner.z));
          const incidence: number = Math.abs(
            face.normal.x * corner.x + face.normal.y * corner.y + face.normal.z * corner.z - face.offset,
          );
          assert.ok(incidence <= 1e-12, `loop incidence ${incidence}`);
        }
      }
      assert.ok(hull.buried <= hull.tolerance);
    }
  });

  test("handles non-axis-extrema farthest pairs, permutations, duplicates, interior points, and flat/line inputs", () => {
    // Axis extremes are (±1,0,0), (0,±1,0), (0,0,±1) with max pair distance 2.0,
    // while diagonal corners ±(0.9,0.9,0.9) have true diameter 1.8*sqrt(3) ≈ 3.1177.
    const cloud: readonly IAutoMovieVector3[] = [
      { x: 1, y: 0, z: 0 },
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: -1, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 0, y: 0, z: -1 },
      { x: 0.9, y: 0.9, z: 0.9 },
      { x: -0.9, y: -0.9, z: -0.9 },
    ];
    const base = buildPhysicalHullFaces(cloud);
    const basePlanes = canonicalPlanes(base.faces);
    const reversed = buildPhysicalHullFaces([...cloud].reverse());
    assertPlaneSetClose(canonicalPlanes(reversed.faces), basePlanes);
    const withNoise = buildPhysicalHullFaces([
      ...cloud.slice(4),
      cloud[0]!,
      { x: 0.1, y: -0.2, z: 0.15 },
      ...cloud.slice(0, 4),
      cloud[6]!,
    ]);
    assertPlaneSetClose(canonicalPlanes(withNoise.faces), basePlanes);
    // Nearest supporting plane to (0.1, -0.2, 0.15) is (1, -1, 1)/sqrt(3) at offset 1/sqrt(3).
    assert.ok(Math.abs(withNoise.buried - 0.55 / Math.sqrt(3)) < 1e-12);

    // Coplanar flat cloud and collinear line span no volume.
    for (const degenerate of [
      [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 1, y: 1, z: 0 }],
      [{ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, { x: 2, y: 2, z: 2 }, { x: 3, y: 3, z: 3 }],
    ]) {
      const empty = buildPhysicalHullFaces(degenerate);
      assert.deepEqual(empty.faces, []);
      assert.deepEqual(empty.vertices, []);
      assert.equal(empty.depth, 0);
      assert.equal(empty.buried, 0);
    }
  });

  test("stays O(N) in coordinate reads on interior points and bounds ambiguous exact-extent fallback", () => {
    function countReads(raw: readonly IAutoMovieVector3[]): {
      readonly hull: IAutoMoviePhysicalHullFaces.IHull;
      readonly reads: number;
    } {
      let reads: number = 0;
      const watched: IAutoMovieVector3[] = raw.map((p) => ({
        get x(): number {
          ++reads;
          return p.x;
        },
        get y(): number {
          ++reads;
          return p.y;
        },
        get z(): number {
          ++reads;
          return p.z;
        },
      }));
      const hull: IAutoMoviePhysicalHullFaces.IHull = buildPhysicalHullFaces(watched);
      return { hull, reads };
    }

    const readCounts: number[] = [];
    for (const n of [64, 128, 256]) {
      const pts: IAutoMovieVector3[] = [...cube];
      for (let i: number = 0; i < n; ++i) {
        const fx: number = 0.1 + 0.8 * (((i * 37) % 97) / 97);
        const fy: number = 0.1 + 0.8 * (((i * 53) % 89) / 89);
        const fz: number = 0.1 + 0.8 * (((i * 71) % 83) / 83);
        pts.push({ x: fx, y: fy, z: fz });
      }
      const { hull, reads } = countReads(pts);
      assert.equal(hull.faces.length, 6);
      assert.equal(hull.vertices.length, 8);
      assert.ok(reads <= 60 * n + 2000, `N=${n}: reads=${reads}`);
      readCounts.push(reads);
    }
    // Linear growth gives (256-64)/(128-64) = 3.0; quadratic would be 5.0.
    const ratio: number =
      (readCounts[2]! - readCounts[0]!) / (readCounts[1]! - readCounts[0]!);
    assert.ok(ratio <= 3.5, `non-linear read scaling ratio ${ratio}`);

    // Ambiguous frustum evaluates exact all-pairs diameter at most once.
    const s: number = 9.5e-7;
    const ambiguous = countReads([
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: s, y: 0, z: 0 },
      { x: 0, y: s, z: 0 },
      { x: 0, y: 0, z: s },
    ]);
    assert.equal(ambiguous.hull.faces.length, 5);
    assert.ok(ambiguous.reads < 600, `ambiguous reads=${ambiguous.reads}`);
  });

  test("all-extreme prism with shuffled coplanar duplicates preserves chi = 2, exact supporting planes, and CCW winding", () => {
    const sides: number = 12;
    const base: IAutoMovieVector3[] = [];
    for (let k: number = 0; k < sides; ++k) {
      const angle: number = (2 * Math.PI * k) / sides;
      const x: number = cosBinary64(angle);
      const y: number = sinBinary64(angle);
      base.push({ x, y, z: 0 }, { x, y, z: 2 });
    }
    // Add coplanar cap/side duplicates and deterministic shuffle.
    const augmented: IAutoMovieVector3[] = [
      ...base,
      { x: 0, y: 0, z: 0 },
      { x: 0.25, y: -0.25, z: 2 },
      { x: base[0]!.x, y: base[0]!.y, z: 1 },
      ...base.slice(0, 6),
    ];
    const shuffled: IAutoMovieVector3[] = augmented
      .map((p, idx) => ({ p, key: (idx * 17 + 5) % augmented.length }))
      .sort((a, b) => a.key - b.key)
      .map(({ p }) => p);

    const hull = buildPhysicalHullFaces(shuffled);
    const vCount: number = hull.vertices.length;
    const eCount: number = hull.edges!.length;
    const fCount: number = hull.faces.length;
    assert.equal(vCount, 2 * sides);
    assert.equal(fCount, sides + 2);
    assert.equal(eCount, 3 * sides);
    assert.equal(vCount - eCount + fCount, 2);
    for (const face of hull.faces) {
      assert.ok(counterClockwise(face));
      for (const p of shuffled) {
        const signed: number =
          face.normal.x * p.x + face.normal.y * p.y + face.normal.z * p.z - face.offset;
        assert.ok(signed <= hull.tolerance);
      }
      for (const corner of face.loop) {
        const onPlane: number = Math.abs(
          face.normal.x * corner.x + face.normal.y * corner.y + face.normal.z * corner.z - face.offset,
        );
        assert.ok(onPlane <= hull.tolerance);
      }
    }
  });
});
