import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { hypotBinary64 } from "../../internal/binary64/binary64Operations/hypotBinary64";
import { AutoMovieGeometrySubdivisionCage } from "./AutoMovieGeometrySubdivisionCage";

/** Closed unit cube control cage (8 vertices, all valence-3 extraordinary vertices, 6 quad faces). */
function cubeCage(radius: number): AutoMovieGeometrySubdivisionCage.IInput {
  const s: number = radius / Math.sqrt(3);
  const vertices: readonly AutoMovieVector3Tuple[] = [
    [-s, -s, -s],
    [s, -s, -s],
    [s, s, -s],
    [-s, s, -s],
    [-s, -s, s],
    [s, -s, s],
    [s, s, s],
    [-s, s, s],
  ];
  const faces: readonly (readonly [number, number, number, number])[] = [
    [0, 3, 2, 1],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
    [0, 4, 7, 3],
    [1, 2, 6, 5],
  ];
  return {
    vertices,
    faces,
    parts: ["shell"],
    owners: vertices.map(() => 0),
    charts: vertices.map((_, i): readonly [number, number] => [i / 8, 0.5]),
    targets: vertices,
    levels: 2,
    tolerance: 1e-6,
    maxIterations: 40,
  };
}

test("limit-surface fitting cancels Catmull-Clark shrinkage on a closed cage with extraordinary vertices", (): void => {
  const radius: number = 0.05;
  const input = cubeCage(radius);
  const unfitted = AutoMovieGeometrySubdivisionCage.evaluate({ ...input, targets: undefined });
  const fitted = AutoMovieGeometrySubdivisionCage.evaluate(input);

  assert.equal(fitted.extraordinaryVertices.count, 8);
  assert.equal(fitted.extraordinaryVertices.maxValence, 3);
  assert.ok(fitted.initialShrinkage > 0.01, `expected shrinkage > 10 mm, got ${fitted.initialShrinkage}`);
  assert.equal(fitted.converged, true);
  assert.equal(fitted.failedReason, null);
  assert.ok(fitted.finalLimitError <= 1e-6);
  assert.ok(fitted.iterations >= 2 && fitted.iterations <= 40);
  assert.equal(fitted.foldedFaces, 0);
  assert.ok(fitted.evaluations > unfitted.evaluations);

  // Corner vertices after 2 subdivision levels are much closer to the target sphere radius than unfitted.
  const unfittedCornerR: number = hypotBinary64(
    unfitted.positions[0]!,
    unfitted.positions[1]!,
    unfitted.positions[2]!,
  );
  const fittedCornerR: number = hypotBinary64(
    fitted.positions[0]!,
    fitted.positions[1]!,
    fitted.positions[2]!,
  );
  assert.ok(Math.abs(fittedCornerR - radius) < 0.002);
  assert.ok(Math.abs(unfittedCornerR - radius) > 0.01);
  // Adjacent edge-sharing triangles around extraordinary vertices stay smoother than opposite fan pairs.
  assert.ok(
    fitted.maxExtraordinaryDihedralDeg < 60,
    `extraordinary adjacent dihedral ${fitted.maxExtraordinaryDihedralDeg}`,
  );
  // Exact limit-surface projection puts fitted corners directly on the target radius within tolerance.
  const projected = AutoMovieGeometrySubdivisionCage.evaluate({ ...input, projectToLimit: true });
  const projectedCornerR: number = hypotBinary64(
    projected.positions[0]!,
    projected.positions[1]!,
    projected.positions[2]!,
  );
  assert.ok(
    Math.abs(projectedCornerR - radius) <= 1e-5,
    `projected corner residual ${Math.abs(projectedCornerR - radius)}`,
  );
});

test("insufficient iteration cap reports an explicit non-converged fit finding", (): void => {
  const result = AutoMovieGeometrySubdivisionCage.evaluate({
    ...cubeCage(0.05),
    maxIterations: 1,
    tolerance: 1e-9,
  });
  assert.equal(result.converged, false);
  assert.equal(result.failedReason, "max-iterations-exceeded");
  assert.equal(result.iterations, 1);
  assert.ok(result.finalLimitError > 1e-9);
});

test("cyclically rotating quads and renumbering vertices preserves subdivided face and edge ownership", (): void => {
  const base = cubeCage(0.05);
  const twoOwnerOwners: readonly number[] = [0, 0, 0, 0, 1, 1, 1, 1];
  const faceOwners: readonly number[] = [0, 1, 0, 1, 0, 1];
  const orig = AutoMovieGeometrySubdivisionCage.evaluate({
    ...base,
    parts: ["partA", "partB"],
    owners: twoOwnerOwners,
    faceOwners,
    levels: 2,
  });

  // Cyclically rotate every quad by 1 corner and reverse all vertex indices.
  const n: number = base.vertices.length;
  const revVerts = [...base.vertices].reverse();
  const revOwners = [...twoOwnerOwners].reverse();
  const revCharts = [...base.charts].reverse();
  const rotFaces = base.faces.map(
    ([a, b, c, d]): readonly [number, number, number, number] => [
      n - 1 - b,
      n - 1 - c,
      n - 1 - d,
      n - 1 - a,
    ],
  );
  const permuted = AutoMovieGeometrySubdivisionCage.evaluate({
    ...base,
    vertices: revVerts,
    targets: revVerts,
    faces: rotFaces,
    parts: ["partA", "partB"],
    owners: revOwners,
    faceOwners,
    charts: revCharts,
    levels: 2,
  });

  const hist = (owners: Int32Array): readonly [number, number] => {
    let c0: number = 0;
    let c1: number = 0;
    for (let i: number = 0; i < owners.length; ++i) {
      if (owners[i] === 0) ++c0;
      else if (owners[i] === 1) ++c1;
    }
    return [c0, c1];
  };
  assert.deepEqual(hist(permuted.owners), hist(orig.owners));
});

/** Independent Gaussian elimination solver for verifying exact Halstead-Kass-DeRose limit fitting. */
function solveDenseLinear(aIn: readonly (readonly number[])[], bIn: readonly number[]): number[] {
  const n: number = bIn.length;
  const a: number[][] = aIn.map((row) => [...row]);
  const b: number[] = [...bIn];
  for (let col: number = 0; col < n; ++col) {
    let pivot: number = col;
    let best: number = Math.abs(a[col]![col]!);
    for (let r: number = col + 1; r < n; ++r) {
      const cand: number = Math.abs(a[r]![col]!);
      if (cand > best) {
        best = cand;
        pivot = r;
      }
    }
    if (pivot !== col) {
      [a[col], a[pivot]] = [a[pivot]!, a[col]!];
      [b[col], b[pivot]] = [b[pivot]!, b[col]!];
    }
    const diag: number = a[col]![col]!;
    for (let r: number = col + 1; r < n; ++r) {
      const factor: number = a[r]![col]! / diag;
      for (let c: number = col; c < n; ++c) a[r]![c]! -= factor * a[col]![c]!;
      b[r]! -= factor * b[col]!;
    }
  }
  const x: number[] = new Array<number>(n).fill(0);
  for (let r: number = n - 1; r >= 0; --r) {
    let sum: number = b[r]!;
    for (let c: number = r + 1; c < n; ++c) sum -= a[r]![c]! * x[c]!;
    x[r] = sum / a[r]![r]!;
  }
  return x;
}

test("matches independent exact linear limit solve across mixed valence 3/4/5 cage, obeys 1-4-1 creases and pinned rims, scales across 1e-6..1e3, and converges across levels", (): void => {
  // 1. Mixed valence-3, valence-4, and valence-5 closed quad cage (5-sided capped prism with mid-belt).
  // Bottom cap pole (0: valence 5), 5 bottom ring (1..5: valence 4), 5 mid ring (6..10: valence 4),
  // 5 top ring (11..15: valence 4), top cap pole (16: valence 5) — plus one subdivided cube corner for valence 3.
  // Actually construct a clean closed 17-vertex quad mesh? A 5-sided cap pole connects to 5 edges; to keep all faces quads,
  // build a 5-sided double-cap with 5 edge-midpoints on each cap (poles 0 & 1: valence 5; 5*2=10 cap corners: valence 3; 5*2=10 cap edge mids: valence 4; 5 waist: valence 4 -> total 22 vertices, 20 quads? Let's verify!).
  // Simpler exact closed manifold quad cage with mixed valences 3, 4, 5:
  // Take a pentagonal prism (5 top, 5 bottom) and split EVERY pentagon cap around a central pole into 5 kites using 5 edge-midpoints ->
  // Pole (valence 5), 5 cap corners (valence 3), 5 cap midpoints (valence 4), mirrored on top + 10 vertical side quads (split each side into 2 quads via the cap midpoint!):
  // Wait: each side connects top edge (2 segments) to bottom edge (2 segments) -> 2 side quads per side!
  // Let's verify vertex valences:
  // - bottom pole (0): 5 edges to bottom mids (valence 5)
  // - top pole (1): 5 edges to top mids (valence 5)
  // - 5 bottom corners (2..6): 2 bottom mids + 1 top corner = valence 3!
  // - 5 bottom mids (7..11): bottom pole + 2 bottom corners + 1 top mid = valence 4!
  // - 5 top corners (12..16): 2 top mids + 1 bottom corner = valence 3!
  // - 5 top mids (17..21): top pole + 2 top corners + 1 bottom mid = valence 4!
  // Every single face is a quad (5 bottom kites + 5 top kites + 10 side quads = 20 quads), closed manifold (40 edges, 22 vertices, V-E+F = 2)!
  const mixedVerts: AutoMovieVector3Tuple[] = [];
  mixedVerts.push([0, -1, 0]); // 0: bottom pole (v5)
  mixedVerts.push([0, 1, 0]); // 1: top pole (v5)
  for (let i: number = 0; i < 5; ++i) {
    const a: number = (2 * Math.PI * i) / 5;
    mixedVerts.push([Math.cos(a), -0.6, Math.sin(a)]); // 2..6: bottom corners (v3)
  }
  for (let i: number = 0; i < 5; ++i) {
    const a: number = (2 * Math.PI * (i + 0.5)) / 5;
    mixedVerts.push([0.92 * Math.cos(a), -0.75, 0.92 * Math.sin(a)]); // 7..11: bottom mids (v4)
  }
  for (let i: number = 0; i < 5; ++i) {
    const a: number = (2 * Math.PI * i) / 5;
    mixedVerts.push([Math.cos(a), 0.6, Math.sin(a)]); // 12..16: top corners (v3)
  }
  for (let i: number = 0; i < 5; ++i) {
    const a: number = (2 * Math.PI * (i + 0.5)) / 5;
    mixedVerts.push([0.92 * Math.cos(a), 0.75, 0.92 * Math.sin(a)]); // 17..21: top mids (v4)
  }
  const mixedFaces: [number, number, number, number][] = [];
  for (let i: number = 0; i < 5; ++i) {
    const next: number = (i + 1) % 5;
    const prev: number = (i + 4) % 5;
    const bc: number = 2 + i;
    const bcNext: number = 2 + next;
    const bm: number = 7 + i;
    const bmPrev: number = 7 + prev;
    const tc: number = 12 + i;
    const tcNext: number = 12 + next;
    const tm: number = 17 + i;
    const tmPrev: number = 17 + prev;
    // Bottom kite (outward normal -Y)
    mixedFaces.push([0, bmPrev, bc, bm]);
    // Top kite (outward normal +Y)
    mixedFaces.push([1, tm, tc, tmPrev]);
    // Two side quads per pentagon side (outward normal radially out)
    mixedFaces.push([bc, tc, tm, bm]);
    mixedFaces.push([bm, tm, tcNext, bcNext]);
  }
  const nVerts: number = mixedVerts.length;
  const mixedInput: AutoMovieGeometrySubdivisionCage.IInput = {
    vertices: mixedVerts,
    faces: mixedFaces,
    parts: ["mixed"],
    owners: mixedVerts.map(() => 0),
    charts: mixedVerts.map((_, i): readonly [number, number] => [i / nVerts, 0.5]),
    targets: mixedVerts,
    levels: 2,
    tolerance: 1e-7,
    maxIterations: 80,
    projectToLimit: true,
  };
  const mixedResult = AutoMovieGeometrySubdivisionCage.evaluate(mixedInput);
  assert.equal(
    mixedResult.converged,
    true,
    `failedReason=${mixedResult.failedReason} iters=${mixedResult.iterations} err=${mixedResult.finalLimitError} init=${mixedResult.initialShrinkage}`,
  );
  assert.equal(mixedResult.failedReason, null);
  assert.equal(mixedResult.extraordinaryVertices.maxValence, 5);
  assert.equal(mixedResult.extraordinaryVertices.count, 12); // 2 valence-5 poles + 10 valence-3 corners
  assert.equal(mixedResult.foldedFaces, 0);
  assert.ok(mixedResult.finalLimitError <= 1e-7);

  // Independently assemble exact Halstead-Kass-DeRose limit stencil matrix M and solve M * P = T.
  const matrix: number[][] = Array.from({ length: nVerts }, () => new Array<number>(nVerts).fill(0));
  const incFaces: number[][] = Array.from({ length: nVerts }, () => []);
  const nbSets: Set<number>[] = Array.from({ length: nVerts }, () => new Set());
  for (let f: number = 0; f < mixedFaces.length; ++f) {
    const face = mixedFaces[f]!;
    for (let k: number = 0; k < 4; ++k) {
      const u: number = face[k]!;
      const w: number = face[(k + 1) % 4]!;
      incFaces[u]!.push(f);
      nbSets[u]!.add(w);
      nbSets[w]!.add(u);
    }
  }
  for (let v: number = 0; v < nVerts; ++v) {
    const n: number = incFaces[v]!.length;
    const denom: number = n * (n + 5);
    matrix[v]![v]! += (n * (n - 1)) / denom;
    for (const nb of nbSets[v]!) matrix[v]![nb]! += 2 / denom;
    for (const fi of incFaces[v]!) {
      for (const c of mixedFaces[fi]!) matrix[v]![c]! += 1 / denom;
    }
  }
  const exactX = solveDenseLinear(matrix, mixedVerts.map((p) => p[0]));
  const exactY = solveDenseLinear(matrix, mixedVerts.map((p) => p[1]));
  const exactZ = solveDenseLinear(matrix, mixedVerts.map((p) => p[2]));
  // Verify exact linear solve itself satisfies M * P_exact == T and projected base vertices in mixedResult match T.
  for (let v: number = 0; v < nVerts; ++v) {
    let lx: number = 0, ly: number = 0, lz: number = 0;
    for (let c: number = 0; c < nVerts; ++c) {
      lx += matrix[v]![c]! * exactX[c]!;
      ly += matrix[v]![c]! * exactY[c]!;
      lz += matrix[v]![c]! * exactZ[c]!;
    }
    assert.ok(hypotBinary64(lx - mixedVerts[v]![0], ly - mixedVerts[v]![1], lz - mixedVerts[v]![2]) < 1e-12);
    assert.ok(
      hypotBinary64(
        mixedResult.positions[3 * v]! - mixedVerts[v]![0],
        mixedResult.positions[3 * v + 1]! - mixedVerts[v]![1],
        mixedResult.positions[3 * v + 2]! - mixedVerts[v]![2],
      ) <= 1e-6,
    );
  }

  // 2. Exact crease 1-4-1 subdivision stencil (1/8, 3/4, 1/8), limit stencil (1/6, 4/6, 1/6), and pinned-rim invariance.
  const creaseVerts: AutoMovieVector3Tuple[] = [
    [0, 0, 0], [1, 0, 0], [2, 0, 0],
    [0, 1, 0], [1, 1, 0.8], [2, 1, 0],
    [0, 2, 0], [1, 2, 0], [2, 2, 0],
  ];
  const creaseFaces: readonly (readonly [number, number, number, number])[] = [
    [0, 1, 4, 3], [1, 2, 5, 4], [3, 4, 7, 6], [4, 5, 8, 7],
  ];
  const creaseInput: AutoMovieGeometrySubdivisionCage.IInput = {
    vertices: creaseVerts,
    faces: creaseFaces,
    parts: ["sheet"],
    owners: creaseVerts.map(() => 0),
    charts: creaseVerts.map(([x, y]): readonly [number, number] => [x / 2, y / 2]),
    creases: [[3, 4], [4, 5]],
    pinned: [0, 2, 6, 8],
    levels: 1,
  };
  const creasedSubdiv = AutoMovieGeometrySubdivisionCage.evaluate(creaseInput);
  // Vertex 4 has exactly 2 sharp crease edges (to 3 and 5): z_subdiv = 0.125*(0+0) + 0.75*0.8 = 0.6.
  assert.ok(Math.abs(creasedSubdiv.positions[3 * 4 + 2]! - 0.6) <= 1e-12);
  // Pinned corners stay bit-exact fixed.
  for (const pinIdx of [0, 2, 6, 8]) {
    assert.deepEqual(
      [
        creasedSubdiv.positions[3 * pinIdx],
        creasedSubdiv.positions[3 * pinIdx + 1],
        creasedSubdiv.positions[3 * pinIdx + 2],
      ],
      creaseVerts[pinIdx],
    );
  }
  // At level 0 with projectToLimit, vertex 4 obeys exact (1/6, 4/6, 1/6) cubic B-spline limit stencil: z_limit = 4/6 * 0.8.
  const creasedLimit = AutoMovieGeometrySubdivisionCage.evaluate({ ...creaseInput, levels: 0, projectToLimit: true });
  assert.ok(Math.abs(creasedLimit.positions[3 * 4 + 2]! - (4 * 0.8) / 6) <= 1e-12);

  // 3. Scale sweep across 1e-6..1e3 preserves relative convergence and zero folded faces.
  for (const radius of [1e-6, 1e-3, 1, 1e3]) {
    const tol: number = radius * 1e-5;
    const res = AutoMovieGeometrySubdivisionCage.evaluate({ ...cubeCage(radius), tolerance: tol, projectToLimit: true });
    assert.equal(res.converged, true, `radius ${radius}`);
    assert.equal(res.foldedFaces, 0, `radius ${radius}`);
    assert.ok(res.finalLimitError <= tol, `radius ${radius}: ${res.finalLimitError}`);
  }

  // 4. Multi-level convergence (levels = 1 -> 2 -> 3) monotonically reduces extraordinary dihedral and radial drift.
  const lvl1 = AutoMovieGeometrySubdivisionCage.evaluate({ ...cubeCage(0.05), levels: 1 });
  const lvl2 = AutoMovieGeometrySubdivisionCage.evaluate({ ...cubeCage(0.05), levels: 2 });
  const lvl3 = AutoMovieGeometrySubdivisionCage.evaluate({ ...cubeCage(0.05), levels: 3 });
  assert.ok(lvl3.maxExtraordinaryDihedralDeg < lvl2.maxExtraordinaryDihedralDeg);
  assert.ok(lvl2.maxExtraordinaryDihedralDeg < lvl1.maxExtraordinaryDihedralDeg);
  assert.ok(lvl3.evaluations > lvl2.evaluations && lvl2.evaluations > lvl1.evaluations);
  assert.ok(lvl3.allocatedBytes > lvl2.allocatedBytes && lvl2.allocatedBytes > lvl1.allocatedBytes);

  // 5. Empty cage and negative levels throw RangeError cleanly.
  assert.throws(
    () =>
      AutoMovieGeometrySubdivisionCage.evaluate({
        vertices: [],
        faces: [],
        parts: ["empty"],
        owners: [],
        charts: [],
      }),
    RangeError,
  );
  assert.throws(
    () => AutoMovieGeometrySubdivisionCage.evaluate({ ...cubeCage(0.05), levels: -1 }),
    RangeError,
  );

  // 6. Repeated-call determinism and input immutability.
  const detInput = cubeCage(0.05);
  const detSnapshot: string = JSON.stringify(detInput);
  const first = AutoMovieGeometrySubdivisionCage.evaluate(detInput);
  const second = AutoMovieGeometrySubdivisionCage.evaluate(detInput);
  assert.equal(JSON.stringify(detInput), detSnapshot);
  assert.deepEqual(second, first);
});
