import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { boneHeat } from "./boneHeat";
import { coverWeights } from "./coverWeights";

/** Build a convex unit box [-1, 1]^3 hull with triangulated faces. */
function unitBoxCover(): {
  hull: IAutoMoviePhysicalHullFaces.IHull;
  triangles: number[];
} {
  const corners: IAutoMovieVector3[] = [];
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1]) corners.push({ x, y, z });
  const hull: IAutoMoviePhysicalHullFaces.IHull = buildPhysicalHullFaces(corners);
  const indexOf: Map<IAutoMovieVector3, number> = new Map(
    hull.vertices.map((v, i) => [v, i]),
  );
  const triangles: number[] = [];
  for (const face of hull.faces) {
    const a: number = indexOf.get(face.loop[0]!)!;
    for (let i: number = 1; i + 1 < face.loop.length; ++i)
      triangles.push(a, indexOf.get(face.loop[i]!)!, indexOf.get(face.loop[i + 1]!)!);
  }
  return { hull, triangles };
}

/** Unpruned all-plane visibility oracle using direct `boneHeat`. */
function oracleCoverWeights(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  triangles: readonly number[],
  bars: readonly [IAutoMovieVector3, IAutoMovieVector3][],
): readonly Float64Array[] {
  const { weights, blind } = boneHeat({
    vertices: hull.vertices,
    triangles,
    bones: bars.map((bar) => [bar]),
    tolerance: hull.tolerance,
    sees: (_, point) =>
      hull.faces.every(
        ({ normal, offset }) =>
          normal.x * point.x + normal.y * point.y + normal.z * point.z <=
          offset + hull.tolerance,
      ),
  });
  assert.equal(blind.length, 0);
  return weights;
}

/** Wrap a hull so every `face.normal` getter read is counted. */
function countFaceNormals(hull: IAutoMoviePhysicalHullFaces.IHull): {
  tracked: IAutoMoviePhysicalHullFaces.IHull;
  reads(): number;
} {
  let normalReads: number = 0;
  const faces: IAutoMoviePhysicalHullFaces.IFace[] = hull.faces.map((f) => ({
    offset: f.offset,
    loop: f.loop,
    get normal(): IAutoMovieVector3 {
      ++normalReads;
      return f.normal;
    },
  }));
  return {
    tracked: { ...hull, faces },
    reads: (): number => normalReads,
  };
}

describe("coverWeights", () => {
  test("matches unpruned all-plane oracle across interior, crossing, grazing, reversed, and zero-length bars", () => {
    const { hull, triangles } = unitBoxCover();
    const t: number = hull.tolerance;
    const cases: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3][])[] = [
      // Fully interior symmetric bars.
      [
        [{ x: -0.5, y: 0, z: 0 }, { x: -0.2, y: 0, z: 0 }],
        [{ x: 0.2, y: 0, z: 0 }, { x: 0.5, y: 0, z: 0 }],
      ],
      // Reversed bar + zero-length bar.
      [
        [{ x: -0.2, y: 0, z: 0 }, { x: -0.5, y: 0, z: 0 }],
        [{ x: 0.35, y: 0, z: 0 }, { x: 0.35, y: 0, z: 0 }],
      ],
      // Crossing bar protruding outside +x face beside an interior bar.
      [
        [{ x: -0.4, y: 0, z: 0 }, { x: 0.2, y: 0, z: 0 }],
        [{ x: 0.5, y: 0, z: 0 }, { x: 1.5, y: 0, z: 0 }],
      ],
      // Grazing bar sitting at offset + tolerance +- one representable step along +x face.
      [
        [{ x: -0.4, y: 0, z: 0 }, { x: 0.0, y: 0, z: 0 }],
        [{ x: 1 + t - 2 * Number.EPSILON, y: -0.2, z: 0 }, { x: 1 + t + 2 * Number.EPSILON, y: 0.2, z: 0 }],
      ],
      // Outside bar paired with an interior bar: outside bar gets 0 weight everywhere.
      [
        [{ x: -0.3, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 }],
        [{ x: 2.0, y: 0, z: 0 }, { x: 3.0, y: 0, z: 0 }],
      ],
    ];
    for (const bars of cases) {
      const got = coverWeights(hull, triangles, bars);
      const ref = oracleCoverWeights(hull, triangles, bars);
      assert.equal(got.length, ref.length);
      for (let b: number = 0; b < got.length; ++b) {
        assert.equal(got[b]!.length, ref[b]!.length);
        for (let v: number = 0; v < hull.vertices.length; ++v) {
          assert.ok(Number.isFinite(got[b]![v]) && got[b]![v]! >= -1e-12);
          assert.ok(Math.abs(got[b]![v]! - ref[b]![v]!) <= 1e-11, `bar ${b} v ${v}: ${got[b]![v]} vs ${ref[b]![v]}`);
        }
      }
      // Partition of unity at every vertex.
      for (let v: number = 0; v < hull.vertices.length; ++v) {
        let sum: number = 0;
        for (let b: number = 0; b < got.length; ++b) sum += got[b]![v]!;
        assert.ok(Math.abs(sum - 1) <= 1e-11, `vertex ${v} sum ${sum}`);
      }
    }
    // Bar-permutation symmetry on the box and exact X-reflection symmetry on a symmetric octahedron.
    const barLeft: [IAutoMovieVector3, IAutoMovieVector3] = [{ x: -0.5, y: 0, z: 0 }, { x: -0.2, y: 0, z: 0 }];
    const barRight: [IAutoMovieVector3, IAutoMovieVector3] = [{ x: 0.2, y: 0, z: 0 }, { x: 0.5, y: 0, z: 0 }];
    const forward = coverWeights(hull, triangles, [barLeft, barRight]);
    const swapped = coverWeights(hull, triangles, [barRight, barLeft]);
    for (let v: number = 0; v < hull.vertices.length; ++v) {
      assert.ok(Math.abs(forward[0]![v]! - swapped[1]![v]!) <= 1e-11);
      assert.ok(Math.abs(forward[1]![v]! - swapped[0]![v]!) <= 1e-11);
    }
    const octHull = buildPhysicalHullFaces([
      { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 },
      { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 },
    ]);
    const octIndex = new Map(octHull.vertices.map((v, i) => [v, i]));
    const octTris: number[] = [];
    for (const face of octHull.faces) {
      const a: number = octIndex.get(face.loop[0]!)!;
      for (let i: number = 1; i + 1 < face.loop.length; ++i)
        octTris.push(a, octIndex.get(face.loop[i]!)!, octIndex.get(face.loop[i + 1]!)!);
    }
    const sym = coverWeights(octHull, octTris, [barLeft, barRight]);
    for (let v: number = 0; v < octHull.vertices.length; ++v) {
      const p = octHull.vertices[v]!;
      const mirror = octHull.vertices.findIndex(
        (q) => Math.abs(q.x + p.x) < 1e-9 && Math.abs(q.y - p.y) < 1e-9 && Math.abs(q.z - p.z) < 1e-9,
      );
      assert.ok(mirror >= 0);
      assert.ok(Math.abs(sym[0]![v]! - sym[1]![mirror]!) <= 1e-11);
    }
    // All bars outside throws owner RangeError.
    assert.throws(
      () => coverWeights(hull, triangles, [[{ x: 2, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }]]),
      /visible/,
    );
  });

  test("bounds face.normal reads to B*F for interior/outside bars and <= B*F + V*B for one grazing face", () => {
    const { hull, triangles } = unitBoxCover();
    const F: number = hull.faces.length;
    const V: number = hull.vertices.length;

    // 1. All-interior bars: exact B * F face.normal reads (0 per-vertex reads).
    const interiorBars: [IAutoMovieVector3, IAutoMovieVector3][] = [
      [{ x: -0.5, y: 0, z: 0 }, { x: -0.2, y: 0, z: 0 }],
      [{ x: 0.2, y: 0, z: 0 }, { x: 0.5, y: 0, z: 0 }],
      [{ x: 0, y: -0.4, z: 0 }, { x: 0, y: 0.4, z: 0 }],
    ];
    const cInt = countFaceNormals(hull);
    coverWeights(cInt.tracked, triangles, interiorBars);
    assert.equal(cInt.reads(), interiorBars.length * F);

    // 2. Interior + strictly outside bars: <= B * F face.normal reads (outside breaks early).
    const mixedBars: [IAutoMovieVector3, IAutoMovieVector3][] = [
      [{ x: -0.3, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 }],
      [{ x: 3, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }],
      [{ x: -4, y: 0, z: 0 }, { x: -3, y: 0, z: 0 }],
    ];
    const cOut = countFaceNormals(hull);
    coverWeights(cOut.tracked, triangles, mixedBars);
    assert.ok(cOut.reads() <= mixedBars.length * F, `${cOut.reads()} > ${mixedBars.length * F}`);

    // 3. One grazing face on a crossing bar adds at most V * B normal reads.
    const grazingBars: [IAutoMovieVector3, IAutoMovieVector3][] = [
      [{ x: -0.5, y: 0, z: 0 }, { x: -0.1, y: 0, z: 0 }],
      [{ x: 0.5, y: 0, z: 0 }, { x: 1.5, y: 0, z: 0 }],
    ];
    const cGraze = countFaceNormals(hull);
    coverWeights(cGraze.tracked, triangles, grazingBars);
    assert.ok(
      cGraze.reads() <= grazingBars.length * F + V * grazingBars.length,
      `${cGraze.reads()} > ${grazingBars.length * F + V * grazingBars.length}`,
    );
  });
});
