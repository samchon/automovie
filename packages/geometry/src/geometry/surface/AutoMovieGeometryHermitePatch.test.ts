import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64 } from "../../internal/binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../../internal/binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../../internal/binary64/binary64Operations/sinBinary64";
import { AutoMovieGeometryHermitePatch } from "./AutoMovieGeometryHermitePatch";

test("shared border curves with matching transverse derivatives stay watertight and G1 across cylinder patches", (): void => {
  const radius: number = 0.05;
  const height: number = 0.12;
  const cols: number = 9;
  const rows: number = 7;

  const arc = (
    y: number,
    a0: number,
    a1: number,
    tangentY: number,
  ): AutoMovieGeometryHermitePatch.ICurve => ({
    positions: Array.from({ length: cols }, (_, i): AutoMovieVector3Tuple => {
      const a: number = a0 + (a1 - a0) * i / (cols - 1);
      return [radius * cosBinary64(a), y, radius * sinBinary64(a)];
    }),
    tangents: Array.from({ length: cols }, (): AutoMovieVector3Tuple => [0, tangentY, 0]),
  });

  const meridian = (a: number): AutoMovieGeometryHermitePatch.ICurve => ({
    positions: Array.from({ length: rows }, (_, j): AutoMovieVector3Tuple => {
      const y: number = height * j / (rows - 1);
      return [radius * cosBinary64(a), y, radius * sinBinary64(a)];
    }),
    tangents: Array.from({ length: rows }, (): AutoMovieVector3Tuple => [
      -radius * sinBinary64(a) * Math.PI,
      0,
      radius * cosBinary64(a) * Math.PI,
    ]),
  });

  // Two cylinder halves joined along meridians at angle 0 and pi, sharing exact vertices and G1 tangents.
  const curves: readonly AutoMovieGeometryHermitePatch.ICurve[] = [
    arc(0, 0, Math.PI, height),
    arc(height, 0, Math.PI, height),
    arc(0, Math.PI, 2 * Math.PI, height),
    arc(height, Math.PI, 2 * Math.PI, height),
    meridian(0),
    meridian(Math.PI),
  ];

  const mesh = AutoMovieGeometryHermitePatch.evaluate({
    parts: ["frontHalf", "backHalf"],
    curves,
    patches: [
      {
        owner: 0,
        south: { curve: 0 },
        north: { curve: 1 },
        west: { curve: 4 },
        east: { curve: 5 },
        stationRange: [0, 1],
        phaseRange: [0, 0.5],
      },
      {
        owner: 1,
        south: { curve: 2 },
        north: { curve: 3 },
        west: { curve: 5 },
        east: { curve: 4 },
        stationRange: [0, 1],
        phaseRange: [0.5, 1],
      },
    ],
  });

  assert.equal(mesh.foldedFaces, 0);
  assert.ok(mesh.evaluations > 0 && mesh.allocatedBytes > 0);
  // Adjacent triangles across the shared G1 meridian have matching tangent planes up to chord spacing.
  assert.ok(mesh.maxSmoothSeamAngleDeg < 25, `smooth seam angle ${mesh.maxSmoothSeamAngleDeg}`);
  // Analytic cross-seam tangent-plane mismatch stays near zero independently of chord faceting.
  assert.ok(mesh.maxSmoothTangentGapDeg < 1.0, `analytic tangent gap ${mesh.maxSmoothTangentGapDeg}`);
  // Every interior vertex lies near the analytical cylinder radius (within cubic Hermite circle error).
  for (let v: number = 0; v < mesh.positions.length / 3; ++v) {
    const r: number = hypotBinary64(mesh.positions[3 * v]!, mesh.positions[3 * v + 2]!);
    assert.ok(Math.abs(r - radius) < 0.002, `radial drift ${Math.abs(r - radius)}`);
  }
});

test("independent contact margins stay physically separate even when their positions coincide", (): void => {
  const row = (y: number, z: number): readonly AutoMovieVector3Tuple[] => [
    [0, y, z],
    [0.01, y, z],
    [0.02, y, z],
  ];
  const mesh = AutoMovieGeometryHermitePatch.evaluate({
    parts: ["upper", "lower"],
    curves: [
      { positions: row(0, 0), independentMargin: true },
      { positions: row(0.01, 0) },
      { positions: [[0, 0, 0], [0, 0.01, 0]], independentMargin: true },
      { positions: [[0.02, 0, 0], [0.02, 0.01, 0]], independentMargin: true },
      { positions: row(0, 0), independentMargin: true },
      { positions: row(-0.01, 0) },
      { positions: [[0, 0, 0], [0, -0.01, 0]], independentMargin: true },
      { positions: [[0.02, 0, 0], [0.02, -0.01, 0]], independentMargin: true },
    ],
    patches: [
      {
        owner: 0,
        south: { curve: 0 },
        north: { curve: 1 },
        west: { curve: 2 },
        east: { curve: 3 },
        stationRange: [0, 1],
        phaseRange: [0, 1],
      },
      {
        owner: 1,
        south: { curve: 5 },
        north: { curve: 4 },
        west: { curve: 6, reverse: true },
        east: { curve: 7, reverse: true },
        stationRange: [0, 1],
        phaseRange: [0, 1],
      },
    ],
  });
  const upperAtZero: number[] = [];
  const lowerAtZero: number[] = [];
  for (let v: number = 0; v < mesh.owners.length; ++v) {
    if (Math.abs(mesh.positions[3 * v + 1]!) < 1e-12) {
      if (mesh.owners[v] === 0) upperAtZero.push(mesh.physicalVertices[v]!);
      else lowerAtZero.push(mesh.physicalVertices[v]!);
    }
  }
  assert.ok(upperAtZero.length >= 3 && lowerAtZero.length >= 3);
  const upperSet: Set<number> = new Set(upperAtZero);
  assert.ok(lowerAtZero.every((id) => !upperSet.has(id)));
});

test("reordering patches across a shared boundary preserves per-owner attribution and charts", (): void => {
  const curves: readonly AutoMovieGeometryHermitePatch.ICurve[] = [
    { positions: [[0, 0, 0], [0.01, 0, 0], [0.02, 0, 0]] },
    { positions: [[0, 0.02, 0], [0.01, 0.02, 0], [0.02, 0.02, 0]] },
    { positions: [[0, 0, 0], [0, 0.01, 0], [0, 0.02, 0]] },
    { positions: [[0.02, 0, 0], [0.02, 0.01, 0], [0.02, 0.02, 0]] },
    { positions: [[0.02, 0, 0], [0.03, 0, 0], [0.04, 0, 0]] },
    { positions: [[0.02, 0.02, 0], [0.03, 0.02, 0], [0.04, 0.02, 0]] },
    { positions: [[0.04, 0, 0], [0.04, 0.01, 0], [0.04, 0.02, 0]] },
  ];
  const leftPatch: AutoMovieGeometryHermitePatch.IPatch = {
    owner: 0,
    south: { curve: 0 },
    north: { curve: 1 },
    west: { curve: 2 },
    east: { curve: 3 },
    stationRange: [0, 0.5],
    phaseRange: [0, 0.5],
  };
  const rightPatch: AutoMovieGeometryHermitePatch.IPatch = {
    owner: 1,
    south: { curve: 4 },
    north: { curve: 5 },
    west: { curve: 3 },
    east: { curve: 6 },
    stationRange: [0.5, 1.0],
    phaseRange: [0.5, 1.0],
  };
  const fwd = AutoMovieGeometryHermitePatch.evaluate({ parts: ["left", "right"], curves, patches: [leftPatch, rightPatch] });
  const rev = AutoMovieGeometryHermitePatch.evaluate({ parts: ["left", "right"], curves, patches: [rightPatch, leftPatch] });

  const ownerCounts = (mesh: AutoMovieGeometryHermitePatch.IMesh): readonly [number, number] => {
    let c0: number = 0;
    let c1: number = 0;
    for (let v: number = 0; v < mesh.owners.length; ++v) {
      if (mesh.owners[v] === 0) ++c0;
      else if (mesh.owners[v] === 1) ++c1;
    }
    return [c0, c1];
  };
  assert.deepEqual(ownerCounts(fwd), [9, 9]);
  assert.deepEqual(ownerCounts(rev), [9, 9]);
  // Shared seam rows carry distinct per-owner charts yet identical physical vertex IDs.
  const physLeft = new Set<number>();
  const physRight = new Set<number>();
  for (let v: number = 0; v < fwd.owners.length; ++v) {
    if (Math.abs(fwd.positions[3 * v]! - 0.02) < 1e-12) {
      if (fwd.owners[v] === 0) {
        physLeft.add(fwd.physicalVertices[v]!);
        assert.ok(fwd.charts[2 * v]! <= 0.5 + 1e-12);
      } else {
        physRight.add(fwd.physicalVertices[v]!);
        assert.ok(fwd.charts[2 * v]! >= 0.5 - 1e-12);
      }
    }
  }
  assert.equal(physLeft.size, 3);
  assert.deepEqual([...physLeft].sort((a, b) => a - b), [...physRight].sort((a, b) => a - b));
});

test("a small network far from the origin keeps its corners apart and its seam whole", (): void => {
  // Every coordinate is exact at both places, so the network only moves.
  const step: number = 1 / 4096;
  const build = (offset: number): AutoMovieGeometryHermitePatch.IMesh => {
    const at = (x: number, y: number): AutoMovieVector3Tuple => [offset + step * x, offset + step * y, offset];
    const across = (y: number, x: number): AutoMovieGeometryHermitePatch.ICurve => ({ positions: [at(x, y), at(x + 1, y), at(x + 2, y)] });
    const up = (x: number): AutoMovieGeometryHermitePatch.ICurve => ({ positions: [at(x, 0), at(x, 1), at(x, 2)] });
    return AutoMovieGeometryHermitePatch.evaluate({
      parts: ["one"], curves: [across(0, 0), across(2, 0), across(0, 2), across(2, 2), up(0), up(2), up(4)],
      patches: [
        { owner: 0, south: { curve: 0 }, north: { curve: 1 }, west: { curve: 4 }, east: { curve: 5 }, stationRange: [0, 1], phaseRange: [0, 0.5] },
        { owner: 0, south: { curve: 2 }, north: { curve: 3 }, west: { curve: 5 }, east: { curve: 6 }, stationRange: [0, 1], phaseRange: [0.5, 1] },
      ],
    });
  };
  const [near, far] = [build(0), build(1048576)];
  // Two squares of nine vertices share a side of three.
  assert.equal(new Set(near.physicalVertices).size, 15);
  assert.deepEqual(far.physicalVertices, near.physicalVertices);
  assert.deepEqual(far.indices, near.indices);
  assert.equal(far.foldedFaces, 0);
});

test("scales invariantly across 1e-10..1e7, distinguishes creases and folded faces, refuses invalid inputs, and converges deterministically", (): void => {
  const buildCylinderInput = (
    scale: number,
    cols: number,
    rows: number,
  ): AutoMovieGeometryHermitePatch.IInput => {
    const radius: number = 0.05 * scale;
    const height: number = 0.12 * scale;
    const arc = (y: number, a0: number, a1: number, tangentY: number): AutoMovieGeometryHermitePatch.ICurve => ({
      positions: Array.from({ length: cols }, (_, i): AutoMovieVector3Tuple => {
        const a: number = a0 + (a1 - a0) * i / (cols - 1);
        return [radius * cosBinary64(a), y, radius * sinBinary64(a)];
      }),
      tangents: Array.from({ length: cols }, (): AutoMovieVector3Tuple => [0, tangentY, 0]),
    });
    const meridian = (a: number): AutoMovieGeometryHermitePatch.ICurve => ({
      positions: Array.from({ length: rows }, (_, j): AutoMovieVector3Tuple => {
        const y: number = height * j / (rows - 1);
        return [radius * cosBinary64(a), y, radius * sinBinary64(a)];
      }),
      tangents: Array.from({ length: rows }, (): AutoMovieVector3Tuple => [
        -radius * sinBinary64(a) * Math.PI,
        0,
        radius * cosBinary64(a) * Math.PI,
      ]),
    });
    return {
      parts: ["front", "back"],
      curves: [
        arc(0, 0, Math.PI, height),
        arc(height, 0, Math.PI, height),
        arc(0, Math.PI, 2 * Math.PI, height),
        arc(height, Math.PI, 2 * Math.PI, height),
        meridian(0),
        meridian(Math.PI),
      ],
      patches: [
        {
          owner: 0,
          south: { curve: 0 },
          north: { curve: 1 },
          west: { curve: 4 },
          east: { curve: 5 },
          stationRange: [0, 1],
          phaseRange: [0, 0.5],
        },
        {
          owner: 1,
          south: { curve: 2 },
          north: { curve: 3 },
          west: { curve: 5 },
          east: { curve: 4 },
          stationRange: [0, 1],
          phaseRange: [0.5, 1],
        },
      ],
    };
  };

  // 1. Scale-invariant endpoint welding, normal stability, and zero false folded faces across 17 orders of magnitude.
  const ref = AutoMovieGeometryHermitePatch.evaluate(buildCylinderInput(1, 9, 7));
  for (const scale of [1e-10, 1e-3, 1e3, 1e7]) {
    const scaled = AutoMovieGeometryHermitePatch.evaluate(buildCylinderInput(scale, 9, 7));
    assert.equal(scaled.foldedFaces, 0, `scale ${scale}`);
    assert.equal(scaled.positions.length, ref.positions.length, `scale ${scale}`);
    assert.equal(scaled.indices.length, ref.indices.length, `scale ${scale}`);
    assert.ok(
      Math.abs(scaled.maxSmoothSeamAngleDeg - ref.maxSmoothSeamAngleDeg) < 1e-6,
      `scale ${scale}: ${scaled.maxSmoothSeamAngleDeg} vs ${ref.maxSmoothSeamAngleDeg}`,
    );
    assert.ok(
      Math.abs(scaled.maxSmoothTangentGapDeg - ref.maxSmoothTangentGapDeg) < 1e-6,
      `scale ${scale}: ${scaled.maxSmoothTangentGapDeg} vs ${ref.maxSmoothTangentGapDeg}`,
    );
    const targetR: number = 0.05 * scale;
    let maxRelDrift: number = 0;
    for (let v: number = 0; v < scaled.positions.length / 3; ++v) {
      const r: number = hypotBinary64(scaled.positions[3 * v]!, scaled.positions[3 * v + 2]!);
      const rel: number = Math.abs(r - targetR) / targetR;
      if (rel > maxRelDrift) maxRelDrift = rel;
    }
    assert.ok(maxRelDrift < 0.04, `scale ${scale} relDrift=${maxRelDrift}`);
  }

  // 2. Analytic refinement convergence & exact interior evaluation count + linear byte scaling.
  const coarse = AutoMovieGeometryHermitePatch.evaluate(buildCylinderInput(1, 5, 5));
  const medium = AutoMovieGeometryHermitePatch.evaluate(buildCylinderInput(1, 9, 7));
  const fine = AutoMovieGeometryHermitePatch.evaluate(buildCylinderInput(1, 17, 13));
  assert.equal(coarse.evaluations, 2 * 3 * 3);
  assert.equal(medium.evaluations, 2 * 7 * 5);
  assert.equal(fine.evaluations, 2 * 15 * 11);
  assert.ok(fine.maxSmoothSeamAngleDeg < medium.maxSmoothSeamAngleDeg);
  assert.ok(medium.maxSmoothSeamAngleDeg < coarse.maxSmoothSeamAngleDeg);
  assert.ok(fine.allocatedBytes > medium.allocatedBytes && medium.allocatedBytes > coarse.allocatedBytes);

  // 3. Crease seam reports ~90 deg crease angle with zero smooth seam angle.
  const creaseMesh = AutoMovieGeometryHermitePatch.evaluate({
    parts: ["panelA", "panelB"],
    curves: [
      { positions: [[0, 0, 0], [0.5, 0, 0], [1, 0, 0]] },
      { positions: [[0, 1, 0], [0.5, 1, 0], [1, 1, 0]] },
      { positions: [[0, 0, 0], [0, 0.5, 0], [0, 1, 0]] },
      { positions: [[1, 0, 0], [1, 0.5, 0], [1, 1, 0]], crease: true },
      { positions: [[1, 0, 0], [1, 0, 0.5], [1, 0, 1]] },
      { positions: [[1, 1, 0], [1, 1, 0.5], [1, 1, 1]] },
      { positions: [[1, 0, 1], [1, 0.5, 1], [1, 1, 1]] },
    ],
    patches: [
      {
        owner: 0,
        south: { curve: 0 },
        north: { curve: 1 },
        west: { curve: 2 },
        east: { curve: 3 },
        stationRange: [0, 1],
        phaseRange: [0, 0.5],
      },
      {
        owner: 1,
        south: { curve: 4 },
        north: { curve: 5 },
        west: { curve: 3 },
        east: { curve: 6 },
        stationRange: [0, 1],
        phaseRange: [0.5, 1],
      },
    ],
  });
  assert.equal(creaseMesh.foldedFaces, 0);
  assert.ok(Math.abs(creaseMesh.maxCreaseSeamAngleDeg - 90) < 1e-6);
  assert.equal(creaseMesh.maxSmoothSeamAngleDeg, 0);
  assert.equal(creaseMesh.maxSmoothTangentGapDeg, 0);

  // 4. Both faces of a collapsed patch count as folded at any scale, and nothing gives its vertices a normal.
  for (const s of [1e-3, 1e3]) {
    const degenerate = AutoMovieGeometryHermitePatch.evaluate({
      parts: ["flat"],
      curves: [
        { positions: [[0, 0, 0], [s, 0, 0]] },
        { positions: [[0, 0, 0], [s, 0, 0]] },
        { positions: [[0, 0, 0], [0, 0, 0]] },
        { positions: [[s, 0, 0], [s, 0, 0]] },
      ],
      patches: [
        {
          owner: 0,
          south: { curve: 0 },
          north: { curve: 1 },
          west: { curve: 2 },
          east: { curve: 3 },
          stationRange: [0, 1],
          phaseRange: [0, 1],
        },
      ],
    });
    assert.equal(degenerate.foldedFaces, 2);
    assert.deepEqual(degenerate.normals, new Float64Array(degenerate.positions.length));
  }

  // 5. Invalid inputs throw RangeError cleanly.
  assert.throws(
    () =>
      AutoMovieGeometryHermitePatch.evaluate({
        parts: ["bad"],
        curves: [
          { positions: [[0, 0, 0], [1, 0, 0], [2, 0, 0]] },
          { positions: [[0, 1, 0], [2, 1, 0]] },
          { positions: [[0, 0, 0], [0, 1, 0]] },
          { positions: [[2, 0, 0], [2, 1, 0]] },
        ],
        patches: [
          {
            owner: 0,
            south: { curve: 0 },
            north: { curve: 1 },
            west: { curve: 2 },
            east: { curve: 3 },
            stationRange: [0, 1],
            phaseRange: [0, 1],
          },
        ],
      }),
    RangeError,
  );
  assert.throws(
    () =>
      AutoMovieGeometryHermitePatch.evaluate({
        parts: ["bad"],
        curves: [{ positions: [[0, 0, 0]] }],
        patches: [],
      }),
    RangeError,
  );
  assert.throws(
    () =>
      AutoMovieGeometryHermitePatch.evaluate({
        parts: ["bad"],
        curves: [{ positions: [[0, 0, 0], [1, 0, 0]] }],
        patches: [
          {
            owner: 0,
            south: { curve: 0 },
            north: { curve: 0 },
            west: { curve: 0 },
            east: { curve: 99 },
            stationRange: [0, 1],
            phaseRange: [0, 1],
          },
        ],
      }),
    RangeError,
  );

  // 6. Repeated-call determinism and input immutability.
  const input = buildCylinderInput(1, 9, 7);
  const snapshot: string = JSON.stringify(input);
  const first = AutoMovieGeometryHermitePatch.evaluate(input);
  const second = AutoMovieGeometryHermitePatch.evaluate(input);
  assert.equal(JSON.stringify(input), snapshot);
  assert.deepEqual(second, first);
});
