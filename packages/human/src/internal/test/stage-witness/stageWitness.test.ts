import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinNode } from "../../profile-loft/IHumanSkinNode";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import type { IHumanSurface } from "../../profile-loft/IHumanSurface";
import { buildHumanSurface } from "../../profile-loft/buildHumanSurface";
import { meshHumanSurface } from "../../profile-loft/meshHumanSurface";
import { HUMAN_SKIN_ARCHIVE_LIMIT } from "../../skin-rig/archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import { decodeHumanSkin } from "../../skin-rig/archive/decodeHumanSkin";
import { encodeHumanSkin } from "../../skin-rig/archive/encodeHumanSkin";
import { trimHumanSkin } from "../../skin-rig/trimHumanSkin";
import { bindHumanTube } from "../skin-rig/bindHumanTube";
import type { IHumanStageWitnessMesh } from "./IHumanStageWitnessMesh";
import type { IHumanStageWitnessSpec } from "./IHumanStageWitnessSpec";
import { compareHumanStages } from "./compareHumanStages";
import { evaluateSectionSegments } from "./evaluateSectionSegments";
import { inspectHumanSketchStage } from "./inspectHumanSketchStage";
import { inspectHumanStageIntersections } from "./inspectHumanStageIntersections";
import { inspectHumanStageMesh } from "./inspectHumanStageMesh";

/**
 * Build a closed triangulated cylinder along Y in skin metres (+X forward, +Y up, +Z right)
 * with optional center shift, radial shelf, intentional crease, or omitted protrusion.
 */
function buildSyntheticClosedTube(options: {
  readonly radius: number;
  readonly halfHeight: number;
  readonly rings: number;
  readonly segments: number;
  readonly shiftCenter?: AutoMovieVector3Tuple;
  readonly radialBump?: (y: number, angle: number) => number;
  readonly flipTriangle?: number;
  readonly chartZigzag?: boolean;
  readonly cavityDepth?: number;
  readonly cavityRadius?: number;
}): IHumanStageWitnessMesh {
  const { radius, halfHeight, rings, segments } = options;
  const shift: AutoMovieVector3Tuple = options.shiftCenter ?? [0, 0, 0];
  const positions: number[] = [];
  const indices: number[] = [];
  const owners: number[] = [];
  const charts: number[] = [];

  // Bottom pole (index 0) and top pole (index 1).
  positions.push(shift[0], shift[1] - halfHeight, shift[2]);
  owners.push(0);
  charts.push(0, 0);

  const topY: number =
    options.cavityDepth !== undefined
      ? shift[1] + halfHeight - options.cavityDepth
      : shift[1] + halfHeight;
  positions.push(shift[0], topY, shift[2]);
  owners.push(0);
  charts.push(1, 0);

  const ringStart: number = 2;
  for (let r: number = 0; r < rings; ++r) {
    const t: number = r / (rings - 1);
    const y: number = -halfHeight + 2 * halfHeight * t;
    for (let s: number = 0; s < segments; ++s) {
      const angle: number = (2 * Math.PI * s) / segments;
      const bump: number = options.radialBump ? options.radialBump(y, angle) : 0;
      const rad: number = radius + bump;
      const x: number = shift[0] + rad * AutoMovieGeometryMath.cos(angle);
      const z: number = shift[2] + rad * AutoMovieGeometryMath.sin(angle);
      positions.push(x, shift[1] + y, z);
      const zigzag: number = options.chartZigzag ? ((r + s) % 2) : 0;
      owners.push(zigzag);
      charts.push(t + 0.03 * zigzag, s / segments + 0.05 * (s % 2) * zigzag);
    }
  }

  // Optional inner recessed ring at the top opening when cavityDepth is requested.
  let cavityRingStart: number = -1;
  if (options.cavityDepth !== undefined && options.cavityRadius !== undefined) {
    cavityRingStart = ringStart + rings * segments;
    for (let s: number = 0; s < segments; ++s) {
      const angle: number = (2 * Math.PI * s) / segments;
      const x: number = shift[0] + options.cavityRadius * AutoMovieGeometryMath.cos(angle);
      const z: number = shift[2] + options.cavityRadius * AutoMovieGeometryMath.sin(angle);
      positions.push(x, shift[1] + halfHeight - options.cavityDepth, z);
      owners.push(1);
      charts.push(1, s / segments);
    }
  }

  // Bottom cap (outward normal -Y; with x=r cos, z=r sin, (v1-v0)x(v2-v0) points +Y if s increases, so wind (0, ring+s, ring+next) for -Y).
  for (let s: number = 0; s < segments; ++s) {
    const next: number = (s + 1) % segments;
    indices.push(0, ringStart + s, ringStart + next);
  }
  // Side strips (outward radial normal).
  for (let r: number = 0; r < rings - 1; ++r) {
    const row0: number = ringStart + r * segments;
    const row1: number = ringStart + (r + 1) * segments;
    for (let s: number = 0; s < segments; ++s) {
      const next: number = (s + 1) % segments;
      indices.push(row0 + s, row1 + s, row1 + next);
      indices.push(row0 + s, row1 + next, row0 + next);
    }
  }
  // Top cap or recessed cavity wall + floor.
  const topRow: number = ringStart + (rings - 1) * segments;
  if (cavityRingStart >= 0) {
    for (let s: number = 0; s < segments; ++s) {
      const next: number = (s + 1) % segments;
      // Top rim down to cavity floor (outward normal faces inward/upward into cavity).
      indices.push(topRow + s, cavityRingStart + s, cavityRingStart + next);
      indices.push(topRow + s, cavityRingStart + next, topRow + next);
      // Cavity floor to depressed top pole (index 1).
      indices.push(1, cavityRingStart + next, cavityRingStart + s);
    }
  } else {
    for (let s: number = 0; s < segments; ++s) {
      const next: number = (s + 1) % segments;
      indices.push(1, topRow + next, topRow + s);
    }
  }

  if (options.flipTriangle !== undefined) {
    const base: number = 3 * options.flipTriangle;
    const tmp: number = indices[base + 1]!;
    indices[base + 1] = indices[base + 2]!;
    indices[base + 2] = tmp;
  }

  return {
    positions: Float64Array.from(positions),
    indices: Uint32Array.from(indices),
    owners: Int32Array.from(owners),
    charts: Float64Array.from(charts),
    parts: ["trunk", "seam"],
  };
}

/** Merge two disjoint witness meshes into one buffer. */
function mergeMeshes(
  a: IHumanStageWitnessMesh,
  b: IHumanStageWitnessMesh,
): IHumanStageWitnessMesh {
  const offset: number = a.positions.length / 3;
  const positions: Float64Array = new Float64Array(a.positions.length + b.positions.length);
  for (let i: number = 0; i < a.positions.length; ++i) positions[i] = a.positions[i]!;
  for (let i: number = 0; i < b.positions.length; ++i)
    positions[a.positions.length + i] = b.positions[i]!;
  const indices: Uint32Array = new Uint32Array(a.indices.length + b.indices.length);
  for (let i: number = 0; i < a.indices.length; ++i) indices[i] = a.indices[i]!;
  for (let i: number = 0; i < b.indices.length; ++i)
    indices[a.indices.length + i] = b.indices[i]! + offset;
  return { positions, indices };
}

/** Build a synthetic cylinder sketch in millimetres (left, up, forward) matching skin coordinates. */
function sketchCylinder(
  radiusMm: number,
  halfHeightMm: number,
  shiftMm: AutoMovieVector3Tuple = [0, 0, 0],
  segments: number = 24,
): IHumanSkinSketch {
  const rows: AutoMovieVector3Tuple[][] = [-1, -0.5, 0, 0.5, 1].map((w) =>
    Array.from({ length: segments }, (_, i): AutoMovieVector3Tuple => {
      const a: number = (2 * Math.PI * i) / segments;
      // Skin [x=fz, y=uy, z=-lx] -> sketch [lx=-z, uy=y, fz=x].
      return [
        shiftMm[0] - radiusMm * AutoMovieGeometryMath.sin(a),
        shiftMm[1] + w * halfHeightMm,
        shiftMm[2] + radiusMm * AutoMovieGeometryMath.cos(a),
      ];
    }),
  );
  return {
    detail: radiusMm / 4,
    half: radiusMm,
    start: [shiftMm[0], shiftMm[1] - halfHeightMm - radiusMm / 2, shiftMm[2]],
    end: [shiftMm[0], shiftMm[1] + halfHeightMm + radiusMm / 2, shiftMm[2]],
    rows,
  };
}

test("injecting a missing digit, reversed face, lost opening, shifted ring and extra shelf locates the earliest failing stage while ignoring chart-only zigzags", (): void => {
  const radius: number = 0.04;
  const halfHeight: number = 0.08;
  const digitCenter: AutoMovieVector3Tuple = [0, 0, -0.09];
  const rimPoints: AutoMovieVector3Tuple[] = Array.from({ length: 8 }, (_, i) => {
    const a: number = (2 * Math.PI * i) / 8;
    return [
      radius * AutoMovieGeometryMath.cos(a),
      halfHeight,
      radius * AutoMovieGeometryMath.sin(a),
    ];
  });
  const baseBody = buildSyntheticClosedTube({
    radius,
    halfHeight,
    rings: 9,
    segments: 32,
    cavityDepth: 0.02,
    cavityRadius: 0.015,
  });
  const leftDigit = buildSyntheticClosedTube({
    radius: 0.008,
    halfHeight: 0.02,
    rings: 5,
    segments: 12,
    shiftCenter: digitCenter,
  });
  const cleanMesh = mergeMeshes(baseBody, leftDigit);
  const cleanSketches: Readonly<Record<string, IHumanSkinSketch>> = {
    trunk: sketchCylinder(40, 80, [0, 0, 0], 32),
    index: sketchCylinder(8, 20, [90, 0, 0]), // +90 mm left -> -0.09 m right (skin Z)
    cavity: sketchCylinder(15, 20, [0, 70, 0]),
  };

  const spec: IHumanStageWitnessSpec = {
    parts: [
      { feature: "trunk", side: "midline", probe: [0, 0, 0], radius: 0.05, minTriangles: 4 },
      { feature: "index", side: "left", probe: digitCenter, radius: 0.025, minTriangles: 4 },
    ],
    openings: [
      {
        feature: "oralCavity",
        side: "midline",
        center: [0, halfHeight, 0],
        axis: [0, -1, 0],
        radius: 0.02,
        minDepth: 0.015,
        minInteriorSamples: 4,
        orderedRim: rimPoints,
        rimTolerance: 0.003,
      },
    ],
    sections: [
      {
        feature: "chestRing",
        side: "midline",
        origin: [0, 0, 0],
        normal: [0, 1, 0],
        uAxis: [1, 0, 0],
        vAxis: [0, 0, 1],
        expectedCenter: [0, 0, 0],
        expectedRadius: () => radius,
        maxRadius: 0.065,
        positionTolerance: 0.0015,
        slopeTolerance: 0.01,
        curvatureTolerance: 0.05,
        spacingStabilityTolerance: 0.008,
      },
    ],
    profileSampleCounts: [16, 32],
    stageDriftTolerance: 0.0005,
  };

  // A 24-gon is not the same section as the 32-sided mesh. Every
  // other coarse ray reaches a chord midpoint. The first fine ray
  // beside a corner lies pi/48 from that chord's normal.
  const coarse = 2 * radius * (1 - Math.cos(Math.PI / 24)) / (Math.PI / 8) ** 2;
  const fine = 2 * radius * (1 - Math.cos(Math.PI / 24) / Math.cos(Math.PI / 48)) / (Math.PI / 16) ** 2;
  const faceted = compareHumanStages({
    sampledRing: { ...cleanSketches, trunk: sketchCylinder(40, 80) },
  }, spec, { cavities: new Set(["cavity"]) });
  assert.equal(faceted.earliestFailure?.kind, "extraShelf");
  assert.ok(fine - coarse > spec.sections![0]!.spacingStabilityTolerance!);
  assert.ok(Math.abs(faceted.earliestFailure.measured! - (fine - coarse)) < 1e-12);

  // 1. Clean baseline across stages passes with zero findings.
  const baseline = compareHumanStages(
    {
      analyticSection: cleanSketches,
      sampledRing: cleanSketches,
      isolatedLoft: cleanMesh,
      rawAssembly: cleanMesh,
      outerSkin: cleanMesh,
      sealedTrimmed: cleanMesh,
      packedRest: cleanMesh,
      recoveredArchive: cleanMesh,
    },
    spec,
    { cavities: new Set(["cavity"]) },
  );
  assert.equal(baseline.earliestFailure, null, JSON.stringify(baseline.findings));

  // 2. Chart-only zigzag on unchanged physical geometry produces ZERO physical findings.
  const zigzagBody = buildSyntheticClosedTube({
    radius,
    halfHeight,
    rings: 9,
    segments: 32,
    cavityDepth: 0.02,
    cavityRadius: 0.015,
    chartZigzag: true,
  });
  const zigzagReport = inspectHumanStageMesh(
    "outerSkin",
    mergeMeshes(zigzagBody, leftDigit),
    spec,
  );
  assert.deepEqual(zigzagReport.findings, []);

  // 3. Missing digit injected at outerSkin STILL has closedSphereLike Euler = 2, yet is caught!
  const missingDigit = compareHumanStages(
    {
      analyticSection: cleanSketches,
      sampledRing: cleanSketches,
      rawAssembly: cleanMesh,
      outerSkin: baseBody,
      sealedTrimmed: baseBody,
    },
    spec,
    { cavities: new Set(["cavity"]) },
  );
  const outerReport = missingDigit.reports.find((r) => r.stage === "outerSkin")!;
  assert.equal(outerReport.closedSphereLike, true);
  assert.equal(outerReport.eulerCharacteristic, 2);
  assert.equal(missingDigit.earliestFailure?.stage, "outerSkin");
  assert.equal(missingDigit.earliestFailure?.kind, "missingPart");
  assert.equal(missingDigit.earliestFailure?.side, "left");
  assert.equal(missingDigit.earliestFailure?.feature, "index");

  // 4. Reversed face injected at rawAssembly is located at rawAssembly.
  const flippedMesh = mergeMeshes(
    buildSyntheticClosedTube({
      radius,
      halfHeight,
      rings: 9,
      segments: 32,
      cavityDepth: 0.02,
      cavityRadius: 0.015,
      flipTriangle: 40,
    }),
    leftDigit,
  );
  const reversed = compareHumanStages(
    {
      analyticSection: cleanSketches,
      sampledRing: cleanSketches,
      isolatedLoft: cleanMesh,
      rawAssembly: flippedMesh,
      outerSkin: flippedMesh,
    },
    spec,
    { cavities: new Set(["cavity"]) },
  );
  assert.equal(reversed.earliestFailure?.stage, "rawAssembly");
  assert.equal(reversed.earliestFailure?.kind, "reversedFace");

  // 5. Lost opening injected at sealedTrimmed is located at sealedTrimmed.
  const filledOpeningMesh = mergeMeshes(
    buildSyntheticClosedTube({
      radius,
      halfHeight,
      rings: 9,
      segments: 32,
    }),
    leftDigit,
  );
  const lostOpening = compareHumanStages(
    {
      rawAssembly: cleanMesh,
      outerSkin: cleanMesh,
      sealedTrimmed: filledOpeningMesh,
    },
    spec,
  );
  assert.equal(lostOpening.earliestFailure?.stage, "sealedTrimmed");
  assert.equal(lostOpening.earliestFailure?.kind, "lostOpening");
  assert.equal(lostOpening.earliestFailure?.feature, "oralCavity");

  // 6. Shifted ring injected at sampledRing is located at sampledRing.
  const shiftedSketches: Readonly<Record<string, IHumanSkinSketch>> = {
    ...cleanSketches,
    trunk: sketchCylinder(40, 80, [0, 0, 4], 32), // +4 mm forward shift
  };
  const shifted = compareHumanStages(
    {
      analyticSection: cleanSketches,
      sampledRing: shiftedSketches,
      outerSkin: cleanMesh,
    },
    spec,
    { cavities: new Set(["cavity"]) },
  );
  assert.equal(shifted.earliestFailure?.stage, "sampledRing");
  assert.equal(shifted.earliestFailure?.kind, "shiftedRing");
  assert.equal(shifted.earliestFailure?.feature, "chestRing");

  // 7. Extra smooth shelf (symmetric so centroid stays at 0) vs declared intentional creases at two spacings.
  const shelfAngle: number = Math.PI / 2;
  const shelfBump = (y: number, angle: number): number => {
    const wy: number = AutoMovieGeometryMath.exp(-(y * y) / (2 * 0.02 * 0.02));
    const bumpAt = (target: number): number => {
      let d: number = (angle - target) % (2 * Math.PI);
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      return 0.008 * wy * AutoMovieGeometryMath.exp(-(d * d) / (2 * 0.14 * 0.14));
    };
    return bumpAt(shelfAngle) + bumpAt(-shelfAngle);
  };
  const shelfMesh = mergeMeshes(
    buildSyntheticClosedTube({
      radius,
      halfHeight,
      rings: 9,
      segments: 32,
      cavityDepth: 0.02,
      cavityRadius: 0.015,
      radialBump: shelfBump,
    }),
    leftDigit,
  );
  const shelfCheck = compareHumanStages(
    {
      rawAssembly: cleanMesh,
      outerSkin: shelfMesh,
    },
    spec,
  );
  assert.equal(shelfCheck.earliestFailure?.stage, "outerSkin");
  assert.equal(shelfCheck.earliestFailure?.kind, "extraShelf");
  assert.equal(shelfCheck.earliestFailure?.feature, "chestRing");

  // Declaring those angles as intentional folds/creases separates them from smooth joins.
  const creaseSpec: IHumanStageWitnessSpec = {
    ...spec,
    sections: [
      {
        ...spec.sections![0]!,
        expectedRadius: (angle) => radius + shelfBump(0, angle),
        expectedCenter: undefined,
        creases: [
          { angle: shelfAngle, halfWidth: 0.45 },
          { angle: -shelfAngle, halfWidth: 0.45 },
        ],
      },
    ],
  };
  const creaseReport = inspectHumanStageMesh("outerSkin", shelfMesh, creaseSpec);
  assert.deepEqual(
    creaseReport.findings.filter((f) => f.kind === "extraShelf"),
    [],
  );
});

test("an adjacent digit cannot supply a missing owner or a section at the same height", () => {
  const sketches = { thumb: sketchCylinder(10, 20, [75, 0, 0]), index: sketchCylinder(8, 20, [35, 0, 0]) };
  const report = inspectHumanSketchStage("sampledRing", sketches, {
    parts: [
      { feature: "middle", owner: "middle", side: "left", probe: [0, 0, -0.035], radius: 0.03 },
      { feature: "right index", requireSideMatch: true, side: "right", probe: [0, 0, 0], radius: 0.1 },
    ],
    sections: [{
      feature: "index", side: "left", origin: [0, 0, -0.035], normal: [0, 1, 0],
      uAxis: [1, 0, 0], vAxis: [0, 0, 1], maxRadius: 0.012,
      expectedRadius: () => 0.008, positionTolerance: 0.001,
    }],
  });
  assert.deepEqual(report.findings.map(({ feature }) => feature), ["middle", "right index"]);
});

test("a section without a radius law still needs a complete contour at both spacings", () => {
  const findings = evaluateSectionSegments("sealedTrimmed", [[1, -1, 1, 1]], {
    feature: "wrist", side: "left", origin: [0, 0, 0], normal: [0, 1, 0],
    uAxis: [1, 0, 0], vAxis: [0, 0, 1], positionTolerance: 0, slopeTolerance: 0,
  }, [8, 16]);
  assert.deepEqual(findings.map(({ kind }) => kind), ["missingPart"]);
});

test("sealed normals come from both physical faces across a split chart", () => {
  const u = Math.SQRT1_2;
  const mesh = {
    positions: [0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 2, 0, 0, 1, 1, 0, 1],
    indices: [0, 1, 2, 5, 4, 3],
    physicalVertices: [0, 1, 2, 3, 0, 1],
    normals: [0, u, u, 0, u, u, 0, 0, 1, 0, 1, 0, 0, u, u, 0, u, u],
  };
  const inspect = () => inspectHumanStageMesh("sealedTrimmed", mesh, { expectClosed: false });
  assert.deepEqual(inspect().findings, []);
  for (const vector of [[0, 1, 0], [0, -u, -u], [0, 0, 0], [0, NaN, u]]) {
    mesh.normals.splice(12, 3, ...vector);
    assert.deepEqual(inspect().findings.map(({ kind, side, measured }) =>
      [kind, side, measured]), [["invalidNormal", "right", 1]]);
  }
  mesh.indices[0] = 6;
  assert.throws(inspect, /missing row 6/u);
  mesh.indices[0] = 0;
  mesh.positions[2] = Infinity;
  assert.throws(inspect, /non-finite row 0/u);
});

test("physical witnesses follow referenced rows through chart splits, compaction and loss", () => {
  const original = {
    positions: [9, 9, 9, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1],
    indices: [1, 2, 3, 2, 4, 3],
  };
  const compacted = {
    positions: [...original.positions.slice(3), 1, 0, 1],
    indices: [0, 1, 2, 4, 3, 2],
    physicalVertices: [1, 2, 3, 4, 2],
  };
  const check = (sealedTrimmed: IHumanStageWitnessMesh) => compareHumanStages(
    { outerSkin: original, sealedTrimmed },
    { stageDriftTolerance: 0, expectClosed: false },
  );
  assert.deepEqual(check(compacted).findings, []);
  const lost = check({ ...compacted, indices: [0, 1, 2] });
  assert.equal(lost.earliestFailure?.kind, "missingRow");
  assert.equal(lost.earliestFailure?.measured, 1);
  assert.equal(lost.earliestFailure?.side, "right");
  compacted.positions[3] = 1.25;
  assert.equal(check(compacted).earliestFailure?.kind, "stageDrift");
  assert.equal(check(compacted).earliestFailure?.measured, 0.25);
});

test("a separated chart copy reports its drift and exposes an overlap at the displaced point", () => {
  const report = inspectHumanStageMesh("posedSkin", {
    positions: [0, 0, 0, 4, 0, 0, 0, 4, 0, 1, 1, 0, 2, 1, 0, 1, 2, 0],
    indices: [0, 1, 2, 3, 4, 5],
    physicalVertices: [90, 1, 2, 90, 3, 4],
  }, { expectClosed: false });
  const drift = report.findings.find(({ kind }) => kind === "stageDrift");
  assert.ok(drift);
  assert.match(drift.detail, /physical row 90/);
  assert.equal(drift.measured, Math.SQRT2);
  assert.equal(report.selfIntersections, 1);
});

test("unreferenced and duplicate chart points cannot supply a missing cavity sample", () => {
  const mesh = buildSyntheticClosedTube({
    radius: 0.04, halfHeight: 0.08, rings: 4, segments: 8,
    cavityDepth: 0.02, cavityRadius: 0.015,
  });
  const count = mesh.positions.length / 3;
  const indices = Array.from(mesh.indices);
  indices[indices.indexOf(1)] = count;
  const report = inspectHumanStageMesh("sealedTrimmed", {
    indices, positions: [...Array.from(mesh.positions), 0, 0.06, 0, 0, 0.06, 0],
    physicalVertices: [...Array.from({ length: count }, (_, i) => i), 1, count],
  }, {
    expectedEuler: 2, openings: [{
      feature: "pocket", side: "midline", center: [0, 0.08, 0], axis: [0, -1, 0],
      minDepth: 0.015, radius: 0.01, minInteriorSamples: 2,
    }],
  });
  assert.equal(report.vertices, count);
  assert.deepEqual(report.findings.map(({ kind }) => kind), ["lostOpening"]);
});

test("a physical join must traverse every edge of a subdivided rim in order", () => {
  const mesh = {
    positions: [0, 0, 0, 1, 0, 0, 2, 0, 0, 1, 1, 0],
    indices: [0, 1, 3, 1, 2, 3],
  };
  const inspect = (wrist: number[]) => inspectHumanStageMesh("sealedTrimmed", {
    ...mesh, boundaries: { wrist },
  }, {
    expectClosed: false, boundaries: [{ name: "wrist", side: "left", closed: true }],
  }).findings;
  assert.deepEqual(inspect([0, 1, 2, 3]), []);
  const mislabeled = inspectHumanStageMesh("sealedTrimmed", {
    ...mesh, boundaries: { wrist: [0, 1, 2, 3] }, openBoundaries: new Set(["wrist"]),
  }, {
    expectClosed: false, boundaries: [{ name: "wrist", side: "left", closed: true }],
  });
  assert.deepEqual(mislabeled.findings.map(({ kind, feature }) => [kind, feature]), [["rimOrder", "wrist"]]);
  assert.equal(inspect([0, 2, 3])[0]?.kind, "rimOrder");
  assert.equal(inspect([0, 1, 3, 1, 2, 3])[0]?.kind, "rimOrder");
  assert.equal(inspect([])[0]?.kind, "missingRow");
});

test("a shared rail, folded face and distant point stay distinguishable through a turn and return", () => {
  // A patch of three triangles. Two display copies of the diagonal
  // belong to one physical edge. The last point lies outside the edit.
  for (const turn of [0, 26, 30, 45, 0]) {
    const angle = turn * Math.PI / 180;
    const c = Math.cos(angle), s = Math.sin(angle);
    const place = (x: number, y: number): AutoMovieVector3Tuple => [c * x, y, -s * x];
    const positions = [
      ...place(0, 0), ...place(1, 0), ...place(0, 1), ...place(1, 1), ...place(2, 1),
      ...place(1, 0), ...place(0, 1),
    ];
    const indices = [0, 1, 2, 6, 5, 3, 3, 5, 4];
    const inspect = () => inspectHumanStageMesh("sealedTrimmed", {
      positions, indices, physicalVertices: [0, 1, 2, 3, 40, 1, 2], boundaries: { join: [1, 2] },
    }, {
      expectClosed: false,
      boundaries: [{ name: "join", side: "midline", closed: false, shared: true }],
      expectedOutward: () => [s, 0, c],
      outside: { feature: "join", points: new Map([[40, place(2, 1)]]), tolerance: 0 },
    });
    const clear = inspect();
    assert.deepEqual(clear.findings, []);
    assert.equal(clear.selfIntersections, 0);
    assert.deepEqual(clear.outside, { row: 40, distance: 0 });

    indices.splice(3, 2, 5, 6);
    const reverse = inspect().findings.find(({ kind }) => kind === "rimOrder");
    assert.equal(reverse?.feature, "join");
    assert.match(reverse!.detail, /sample 0 .*faces 0, 1/u);
    indices.splice(3, 2, 6, 5);

    positions.splice(9, 3, ...place(0.25, 0.25));
    const folded = inspect();
    assert.match(folded.findings.find(({ kind }) => kind === "reversedFace")!.detail, /face 1\./u);
    assert.ok(!folded.findings.some(({ kind }) => kind === "rimOrder" || kind === "stageDrift"));
    positions.splice(9, 3, ...place(1, 1));

    positions[13] = 1.125;
    const moved = inspect();
    assert.deepEqual(moved.outside, { row: 40, distance: 0.125 });
    assert.deepEqual(moved.findings.map(({ kind }) => kind), ["stageDrift"]);
    positions[13] = 1;
    assert.deepEqual(inspect(), clear);
  }
});

test("a repeated triangle, a collapsed triangle and detached sheets fail independently", () => {
  const mesh = {
    positions: [0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 2, 0, 1],
    indices: [0, 1, 2, 2, 1, 0, 3, 4, 5],
  };
  const report = inspectHumanStageMesh("outerSkin", mesh, {
    expectClosed: false, expectedComponents: 1,
  });
  assert.equal(report.components, 2);
  for (const kind of ["duplicateFace", "degenerateFace", "componentMismatch"])
    assert.ok(report.findings.some((row) => row.kind === kind));
  assert.equal(report.closedSphereLike, false);
});

test("coplanar containment is a crossing while corner contact and chart neighbours are not", () => {
  const inspect = (point: number, shared: boolean) =>
    inspectHumanStageIntersections(
      [0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0, 0, point, 1, 0, point, 2, 0],
      [0, 1, 2, 3, 4, 5],
      Int32Array.of(0, 1, 2, shared ? 0 : 3, 4, 5),
    );
  assert.deepEqual(inspect(1, false), [{ triangle: 0, other: 1, coplanar: true }]);
  assert.deepEqual(inspect(-1, false), []);
  assert.deepEqual(inspect(1, true), []);
});

test("physical edge incidence, non-manifold vertex fans and self-intersections are caught independently", (): void => {
  // Open edge: remove one triangle from a closed tube.
  const closed = buildSyntheticClosedTube({ radius: 0.03, halfHeight: 0.05, rings: 5, segments: 12 });
  const openMesh: IHumanStageWitnessMesh = {
    positions: closed.positions,
    indices: Uint32Array.from(closed.indices).slice(3),
  };
  const openReport = inspectHumanStageMesh("rawAssembly", openMesh, { checkSelfIntersections: false });
  assert.ok(openReport.openEdges >= 3);
  assert.ok(openReport.findings.some((f) => f.kind === "openEdge"));

  // Non-manifold vertex: two tetrahedra sharing one vertex only.
  const pinchMesh: IHumanStageWitnessMesh = {
    positions: Float64Array.from([
      0, 0, 0,
      0.04, 0, 0, 0, 0.04, 0, 0, 0, 0.04,
      -0.04, 0, 0, 0, -0.04, 0, 0, 0, -0.04,
    ]),
    indices: Uint32Array.from([
      0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3,
      0, 4, 5, 0, 6, 4, 0, 5, 6, 4, 6, 5,
    ]),
  };
  const pinchReport = inspectHumanStageMesh("rawAssembly", pinchMesh, { checkSelfIntersections: false });
  assert.equal(pinchReport.nonManifoldVertices, 1);
  assert.ok(pinchReport.findings.some((f) => f.kind === "nonManifoldVertex"));

  // Self-intersection: two overlapping disjoint closed tubes.
  const tubeA = buildSyntheticClosedTube({ radius: 0.03, halfHeight: 0.05, rings: 4, segments: 10 });
  const tubeB = buildSyntheticClosedTube({
    radius: 0.03,
    halfHeight: 0.05,
    rings: 4,
    segments: 10,
    shiftCenter: [0.02, 0, 0],
  });
  const crossReport = inspectHumanStageMesh("rawAssembly", mergeMeshes(tubeA, tubeB));
  assert.ok(crossReport.selfIntersections > 0);
  assert.ok(crossReport.findings.some((f) => f.kind === "selfIntersection"));
});

test("detached arms, disappearing cavity, trimmed skin and recovered archive preserve independent stage localization", (): void => {
  const rod = (radius: number, shiftLeftMm: number): IHumanSkinSketch => {
    const rows: AutoMovieVector3Tuple[][] = [-1, -0.5, 0, 0.5, 1].map((w) =>
      Array.from({ length: 16 }, (_, i): AutoMovieVector3Tuple => {
        const a: number = (2 * Math.PI * i) / 16;
        return [
          shiftLeftMm + radius * AutoMovieGeometryMath.cos(a),
          w * 6,
          radius * AutoMovieGeometryMath.sin(a),
        ];
      }),
    );
    return {
      detail: radius / 4,
      half: radius,
      start: [shiftLeftMm, -6 - radius / 2, 0],
      end: [shiftLeftMm, 6 + radius / 2, 0],
      rows,
    };
  };
  const pair: IHumanSkinNode = { type: "pair", radius: 0, child: "arm" };
  const sketches: Readonly<Record<string, IHumanSkinSketch>> = {
    arm: rod(3, 12),
    "arm.right": rod(1.5, 12),
  };
  const raw: IHumanSurface = meshHumanSurface(pair, sketches);
  const outer: IHumanSurface = buildHumanSurface(pair, sketches);
  const trimmed = trimHumanSkin({
    positions: Array.from(outer.positions),
    indices: Array.from(outer.indices),
    owners: [...outer.parts],
    coordinates: Array.from({ length: outer.positions.length }, (_, k) =>
      k % 3 === 0 ? outer.owners[k / 3]! : outer.charts[2 * Math.floor(k / 3) + (k % 3) - 1]!,
    ),
  });
  const armSpec: IHumanStageWitnessSpec = {
    checkSelfIntersections: false,
    parts: [
      { feature: "arm", side: "left", probe: [0, 0, -0.012], radius: 0.006, minTriangles: 4 },
      { feature: "arm", side: "right", probe: [0, 0, 0.012], radius: 0.006, minTriangles: 4 },
    ],
  };
  const armStages = compareHumanStages(
    {
      sampledRing: sketches,
      rawAssembly: raw,
      outerSkin: outer,
      sealedTrimmed: {
        positions: trimmed.positions,
        indices: trimmed.indices,
      },
    },
    armSpec,
    { mirrored: new Set(["arm"]) },
  );
  // Both arms exist in sampledRing and rawAssembly; right arm disappears at outerSkin (keepOuterSkin).
  assert.equal(armStages.earliestFailure?.stage, "outerSkin");
  assert.equal(armStages.earliestFailure?.kind, "missingPart");
  assert.equal(armStages.earliestFailure?.side, "right");
  assert.equal(armStages.earliestFailure?.feature, "arm");

  // Archive roundtrip witness on synthetic bound tube: packedRest -> recoveredArchive has zero drift.
  const prepared = bindHumanTube(false).skin;
  const identity: string = AutoMovieGeometryPlainContentOperations.digestPlainContent("stage-witness-tube");
  const archive: Uint8Array<ArrayBuffer> = encodeHumanSkin(
    prepared,
    identity,
    HUMAN_SKIN_ARCHIVE_LIMIT,
  );
  const decoded = decodeHumanSkin(archive, identity, HUMAN_SKIN_ARCHIVE_LIMIT);
  const archiveStages = compareHumanStages(
    {
      packedRest: {
        positions: prepared.bodyMesh.positions,
        indices: prepared.bodyMesh.indices!,
      },
      recoveredArchive: {
        positions: decoded.bodyMesh.positions,
        indices: decoded.bodyMesh.indices!,
      },
    },
    {
      checkSelfIntersections: false,
      expectClosed: false,
      stageDriftTolerance: 0,
    },
  );
  assert.equal(archiveStages.earliestFailure, null, JSON.stringify(archiveStages.findings));
});

test("blocked passage with intact back, permuted rim, touching distinct physical margins, owner-scoped probes and genus mismatch are caught", (): void => {
  const radius: number = 0.04;
  const halfHeight: number = 0.08;
  const rimPoints: AutoMovieVector3Tuple[] = Array.from({ length: 8 }, (_, i) => {
    const a: number = (2 * Math.PI * i) / 8;
    return [
      radius * AutoMovieGeometryMath.cos(a),
      halfHeight,
      radius * AutoMovieGeometryMath.sin(a),
    ];
  });

  // 1. Blocked passage with intact back shell: a flat top cap at y = +halfHeight has back shell vertices
  //    at y = -halfHeight (depth = 160 mm > minDepth = 15 mm), yet first-hit ray tracing catches the front plug!
  const blockedTube = buildSyntheticClosedTube({
    radius,
    halfHeight,
    rings: 9,
    segments: 32,
  });
  const blockedReport = inspectHumanStageMesh("outerSkin", blockedTube, {
    checkSelfIntersections: false,
    openings: [
      {
        feature: "pluggedMouth",
        side: "midline",
        center: [0, halfHeight, 0],
        axis: [0, -1, 0],
        radius: 0.02,
        minDepth: 0.015,
        minInteriorSamples: 1,
        orderedRim: rimPoints,
        rimTolerance: 0.003,
      },
    ],
  });
  assert.ok(
    blockedReport.findings.some((f) => f.kind === "lostOpening" && f.feature === "pluggedMouth"),
    `expected blocked passage with intact back shell to fail lostOpening, got ${JSON.stringify(blockedReport.findings)}`,
  );

  // 2. Permuted rim order on an otherwise valid recessed opening is rejected as rimOrder.
  const openTube = buildSyntheticClosedTube({
    radius,
    halfHeight,
    rings: 9,
    segments: 32,
    cavityDepth: 0.02,
    cavityRadius: 0.015,
  });
  const permutedRim: AutoMovieVector3Tuple[] = [...rimPoints];
  const swap: AutoMovieVector3Tuple = permutedRim[1]!;
  permutedRim[1] = permutedRim[4]!;
  permutedRim[4] = swap;
  const permutedReport = inspectHumanStageMesh("outerSkin", openTube, {
    checkSelfIntersections: false,
    openings: [
      {
        feature: "permutedRim",
        side: "midline",
        center: [0, halfHeight, 0],
        axis: [0, -1, 0],
        radius: 0.02,
        minDepth: 0.015,
        minInteriorSamples: 4,
        orderedRim: permutedRim,
        rimTolerance: 0.003,
      },
    ],
  });
  assert.ok(
    permutedReport.findings.some((f) => f.kind === "rimOrder" && f.feature === "permutedRim"),
    `expected permuted rim to fail rimOrder, got ${JSON.stringify(permutedReport.findings)}`,
  );

  // 3. Touching distinct physical margins within 1 nm stay manifold when physicalVertices are distinct,
  //    whereas crossing triangles with distinct IDs trigger selfIntersection.
  const boxA = buildSyntheticClosedTube({
    radius: 0.01,
    halfHeight: 0.02,
    rings: 3,
    segments: 8,
    shiftCenter: [0, 0, -0.01],
  });
  const boxB = buildSyntheticClosedTube({
    radius: 0.01,
    halfHeight: 0.02,
    rings: 3,
    segments: 8,
    shiftCenter: [0, 0, 0.01],
  });
  const mergedTouching = mergeMeshes(boxA, boxB);
  const distinctIds: Int32Array = Int32Array.from(
    { length: mergedTouching.positions.length / 3 },
    (_, i) => i,
  );
  const touchingReport = inspectHumanStageMesh(
    "outerSkin",
    { ...mergedTouching, physicalVertices: distinctIds },
    { checkSelfIntersections: false },
  );
  assert.equal(touchingReport.nonManifoldEdges, 0);
  assert.equal(touchingReport.nonManifoldVertices, 0);
  assert.equal(touchingReport.components, 2);

  // 4. Owner-scoped part presence prevents a 12 mm digitB probe from counting digitA's near wall (9.1 mm away).
  const onlyDigitA: IHumanStageWitnessMesh = {
    ...boxA,
    owners: new Int32Array(boxA.positions.length / 3).fill(0),
    parts: ["digitA", "digitB"],
  };
  const ownerReport = inspectHumanStageMesh("outerSkin", onlyDigitA, {
    checkSelfIntersections: false,
    parts: [
      {
        feature: "digitB",
        side: "right",
        owner: "digitB",
        requireSideMatch: true,
        probe: [0, 0, 0.008],
        radius: 0.012,
        minTriangles: 4,
      },
    ],
  });
  assert.ok(
    ownerReport.findings.some((f) => f.kind === "missingPart" && f.feature === "digitB"),
    `expected owner-scoped missing digitB finding, got ${JSON.stringify(ownerReport.findings)}`,
  );

  // 5. Genus-1 torus (Euler = 0) fails expectedEuler: 2 with an explicit eulerMismatch finding.
  const uSeg: number = 12;
  const vSeg: number = 8;
  const majorR: number = 0.04;
  const minorR: number = 0.012;
  const torusPos: number[] = [];
  const torusIdx: number[] = [];
  for (let i: number = 0; i < uSeg; ++i) {
    const u: number = (2 * Math.PI * i) / uSeg;
    const cu: number = AutoMovieGeometryMath.cos(u);
    const su: number = AutoMovieGeometryMath.sin(u);
    for (let j: number = 0; j < vSeg; ++j) {
      const v: number = (2 * Math.PI * j) / vSeg;
      const r: number = majorR + minorR * AutoMovieGeometryMath.cos(v);
      torusPos.push(r * cu, minorR * AutoMovieGeometryMath.sin(v), r * su);
    }
  }
  for (let i: number = 0; i < uSeg; ++i) {
    const inx: number = (i + 1) % uSeg;
    for (let j: number = 0; j < vSeg; ++j) {
      const jnx: number = (j + 1) % vSeg;
      const a: number = i * vSeg + j;
      const b: number = inx * vSeg + j;
      const c: number = inx * vSeg + jnx;
      const d: number = i * vSeg + jnx;
      torusIdx.push(a, c, b, a, d, c);
    }
  }
  const torusReport = inspectHumanStageMesh(
    "outerSkin",
    { positions: Float64Array.from(torusPos), indices: Uint32Array.from(torusIdx) },
    { checkSelfIntersections: false, expectedEuler: 2 },
  );
  assert.equal(torusReport.eulerCharacteristic, 0);
  assert.ok(
    torusReport.findings.some((f) => f.kind === "eulerMismatch" && f.measured === 0 && f.limit === 2),
    `expected eulerMismatch finding on genus-1 torus, got ${JSON.stringify(torusReport.findings)}`,
  );
});
