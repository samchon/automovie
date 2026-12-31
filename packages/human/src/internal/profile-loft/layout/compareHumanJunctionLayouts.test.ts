import assert from "node:assert/strict";
import { test } from "vitest";

import type { HumanJunctionBuildVariant } from "../../test/layout/HumanJunctionBuildVariant";
import type { IHumanJunctionTrialResult } from "../../test/layout/IHumanJunctionTrialResult";
import { buildHumanJunctionFixtures } from "../../test/layout/buildHumanJunctionFixtures";
import { evaluateHumanJunctionTrial } from "../../test/layout/evaluateHumanJunctionTrial";
import { inspectHumanStageMesh } from "../../test/stage-witness/inspectHumanStageMesh";
import { inspectHumanStageSection } from "../../test/stage-witness/inspectHumanStageSection";
import { buildHumanSurface } from "../buildHumanSurface";

/** Measure maximum physical drift (mm) across vertices inside an unchanged axis-aligned box. */
function maxDriftInsideBoxMm(
  base: Float64Array,
  edited: Float64Array,
  box: readonly [number, number, number, number, number, number],
): number {
  const [x0, y0, z0, x1, y1, z1] = box;
  const count: number = Math.min(base.length, edited.length) / 3;
  let maxDrift: number = 0;
  for (let v: number = 0; v < count; ++v) {
    const bx: number = base[3 * v]!;
    const by: number = base[3 * v + 1]!;
    const bz: number = base[3 * v + 2]!;
    if (bx < x0 || bx > x1 || by < y0 || by > y1 || bz < z0 || bz > z1) continue;
    const dx: number = edited[3 * v]! - bx;
    const dy: number = edited[3 * v + 1]! - by;
    const dz: number = edited[3 * v + 2]! - bz;
    const d: number = Math.sqrt(dx * dx + dy * dy + dz * dz) * 1000;
    if (d > maxDrift) maxDrift = d;
  }
  return maxDrift;
}

/**
 * Slice a triangle mesh by the physical plane `x = sliceX` (metres) and count connected
 * contour loops plus signed Z bounds across `z = 0` (used for #9090 prejoin & final localization).
 */
function sliceMeshAtX(
  positions: Float64Array,
  indices: Uint32Array,
  sliceX: number,
): {
  readonly loopCount: number;
  readonly minZMm: number;
  readonly maxZMm: number;
  readonly leftMaxZMm: number | null;
  readonly rightMinZMm: number | null;
  readonly signedGapMm: number | null;
} {
  const points: [number, number][] = [];
  const keyToId: Map<string, number> = new Map();
  const edges: [number, number][] = [];
  const getId = (y: number, z: number): number => {
    const key: string = `${Math.round(y * 1e7)},${Math.round(z * 1e7)}`;
    const existing: number | undefined = keyToId.get(key);
    if (existing !== undefined) return existing;
    const id: number = points.length;
    points.push([y, z]);
    keyToId.set(key, id);
    return id;
  };
  const triCount: number = indices.length / 3;
  for (let t: number = 0; t < triCount; ++t) {
    const idx: readonly number[] = [indices[3 * t]!, indices[3 * t + 1]!, indices[3 * t + 2]!];
    const hits: [number, number][] = [];
    for (let e: number = 0; e < 3; ++e) {
      const a: number = idx[e]!;
      const b: number = idx[(e + 1) % 3]!;
      const xa: number = positions[3 * a]!;
      const xb: number = positions[3 * b]!;
      if ((xa < sliceX && xb < sliceX) || (xa > sliceX && xb > sliceX) || xa === xb) continue;
      const u: number = (sliceX - xa) / (xb - xa);
      if (u < 0 || u > 1) continue;
      hits.push([
        positions[3 * a + 1]! + u * (positions[3 * b + 1]! - positions[3 * a + 1]!),
        positions[3 * a + 2]! + u * (positions[3 * b + 2]! - positions[3 * a + 2]!),
      ]);
    }
    if (hits.length >= 2) {
      const p0: number = getId(hits[0]![0], hits[0]![1]);
      const p1: number = getId(hits[1]![0], hits[1]![1]);
      if (p0 !== p1) edges.push([p0, p1]);
    }
  }
  const n: number = points.length;
  if (n === 0) {
    return {
      loopCount: 0,
      minZMm: 0,
      maxZMm: 0,
      leftMaxZMm: null,
      rightMinZMm: null,
      signedGapMm: null,
    };
  }
  const parent: Int32Array = Int32Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]!]!;
      x = parent[x]!;
    }
    return x;
  };
  for (const [u, w] of edges) {
    const ru: number = find(u);
    const rw: number = find(w);
    if (ru !== rw) parent[Math.max(ru, rw)] = Math.min(ru, rw);
  }
  const compBounds: Map<number, { minZ: number; maxZ: number }> = new Map();
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < n; ++i) {
    const z: number = points[i]![1];
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    const r: number = find(i);
    const cur = compBounds.get(r);
    if (cur === undefined) compBounds.set(r, { minZ: z, maxZ: z });
    else {
      if (z < cur.minZ) cur.minZ = z;
      if (z > cur.maxZ) cur.maxZ = z;
    }
  }
  const comps = [...compBounds.values()].sort((a, b) => a.minZ - b.minZ);
  let leftMaxZMm: number | null = null;
  let rightMinZMm: number | null = null;
  let signedGapMm: number | null = null;
  if (comps.length >= 2) {
    leftMaxZMm = comps[0]!.maxZ * 1000;
    rightMinZMm = comps[comps.length - 1]!.minZ * 1000;
    signedGapMm = rightMinZMm - leftMaxZMm;
  }
  return {
    loopCount: comps.length,
    minZMm: minZ * 1000,
    maxZMm: maxZ * 1000,
    leftMaxZMm,
    rightMinZMm,
    signedGapMm,
  };
}

function assertTopologyPasses(result: IHumanJunctionTrialResult, label: string): void {
  assert.equal(result.qualified, true, `${label}: ${result.rejectionReasons.join("; ")}`);
  assert.equal(result.stageReport.openEdges, 0, `${label} openEdges`);
  assert.equal(result.stageReport.nonManifoldEdges, 0, `${label} nonManifoldEdges`);
  assert.equal(result.stageReport.nonManifoldVertices, 0, `${label} nonManifoldVertices`);
  assert.equal(result.stageReport.reversedFaces, 0, `${label} reversedFaces`);
  assert.equal(result.stageReport.selfIntersections, 0, `${label} selfIntersections`);
  assert.equal(result.contactMarginsDistinct, true, `${label} contactMarginsDistinct`);
  assert.equal(result.interiorControlsValid, true, `${label} interiorControlsValid`);
  assert.equal(result.chartMonotonic, true, `${label} chartMonotonic`);
}

test("full four-junction comparison separates analytic G1, #9089/#9090/#9091 mesh witnesses and like-for-like work", (): void => {
  // 1. limbSpan: refined 9-sample G1 vs preserved 5-sample coarse chord faceting control + [42, 84] section witness.
  const limbRefined = evaluateHumanJunctionTrial(buildHumanJunctionFixtures("limbSpan", "average"));
  assertTopologyPasses(limbRefined.control, "limbSpan/control");
  assertTopologyPasses(limbRefined.directPatch, "limbSpan/directPatch");
  assertTopologyPasses(limbRefined.subdivisionCage, "limbSpan/cage");
  assert.ok(
    limbRefined.directPatch.maxHeldOutErrorMm < 0.5,
    `limbSpan directPatch maxHeldOutErrorMm=${limbRefined.directPatch.maxHeldOutErrorMm}`,
  );
  assert.ok(
    limbRefined.directPatch.maxSmoothSeamAngleDeg < 25,
    `limbSpan refined chord dihedral=${limbRefined.directPatch.maxSmoothSeamAngleDeg}`,
  );
  assert.ok(
    limbRefined.directPatch.maxSmoothTangentGapDeg < 1.0,
    `limbSpan analytic G1 tangent gap=${limbRefined.directPatch.maxSmoothTangentGapDeg}`,
  );
  assert.ok(
    limbRefined.subdivisionCage.extraordinaryVertexCount > 0 &&
      limbRefined.subdivisionCage.fitConverged &&
      limbRefined.subdivisionCage.finalLimitErrorMm <= 0.15,
  );
  // Preserved original 5-sample coarse negative control: >25 deg chord faceting despite <1 deg analytic G1.
  const limbCoarse = evaluateHumanJunctionTrial(
    buildHumanJunctionFixtures("limbSpan", "average", { limbArcSamples: 5 }),
  );
  assert.ok(
    limbCoarse.directPatch.maxSmoothSeamAngleDeg > 25,
    `expected coarse 5-sample chord dihedral > 25 deg, got ${limbCoarse.directPatch.maxSmoothSeamAngleDeg}`,
  );
  assert.ok(
    limbCoarse.directPatch.maxSmoothTangentGapDeg < 1.0,
    `coarse 5-sample analytic tangent gap should stay < 1 deg, got ${limbCoarse.directPatch.maxSmoothTangentGapDeg}`,
  );
  // Adaptive [42, 84] inter-ray section check (#9084 witness handoff) on limbSpan mid-span.
  const limbSectionFindings = inspectHumanStageSection(
    "outerSkin",
    limbRefined.directPatch.positions,
    limbRefined.directPatch.indices,
    {
      feature: "limbMidSpan",
      side: "midline",
      origin: [0, 0, 0],
      normal: [0, 1, 0],
      uAxis: [1, 0, 0],
      vAxis: [0, 0, 1],
      positionTolerance: 0.001,
      slopeTolerance: 1.0,
      curvatureTolerance: 2.0,
    },
    [42, 84],
  );
  assert.deepEqual(limbSectionFindings, []);

  // 2. shoulderTrunk: on-surface arm probes + centerline interior controls + original 30 mm probe.
  const shoulder = evaluateHumanJunctionTrial(buildHumanJunctionFixtures("shoulderTrunk", "average"));
  assertTopologyPasses(shoulder.control, "shoulderTrunk/control");
  assertTopologyPasses(shoulder.directPatch, "shoulderTrunk/directPatch");
  assertTopologyPasses(shoulder.subdivisionCage, "shoulderTrunk/cage");
  assert.ok(
    shoulder.control.maxHeldOutErrorMm < 5.0,
    `expected on-surface shoulder control error < 5 mm, got ${shoulder.control.maxHeldOutErrorMm}`,
  );

  // 3. facialAperture: ordered connected rim + first-hit passage depth across all 3 methods.
  const face = evaluateHumanJunctionTrial(buildHumanJunctionFixtures("facialAperture", "average"));
  assertTopologyPasses(face.control, "facialAperture/control");
  assertTopologyPasses(face.directPatch, "facialAperture/directPatch");
  assertTopologyPasses(face.subdivisionCage, "facialAperture/cage");

  // 4. Preserved original bulging digitWeb negative control (#9089, #9090, #9091):
  const bulgingFixture = buildHumanJunctionFixtures("digitWeb", "average");
  const bulgingWeb = evaluateHumanJunctionTrial(bulgingFixture);

  // #9089: reflection proof restores both owners on unpaired digitWeb control-loft.
  assert.equal(bulgingWeb.control.contactReport.missingOwner, false, "digitA/digitB must both be attributed");
  assert.ok(
    bulgingWeb.control.contactReport.ownerAVertices > 0 &&
      bulgingWeb.control.contactReport.ownerBVertices > 0,
  );

  // #9090: measure actual PREJOIN isolated digitA mesh AND FINAL composed mesh across X=18..36 mm.
  const prejoinDigitA = buildHumanSurface("digitA", { digitA: bulgingFixture.sketches.digitA! });
  const prejoinSlice18 = sliceMeshAtX(prejoinDigitA.positions, prejoinDigitA.indices, 0.018);
  const prejoinSlice30 = sliceMeshAtX(prejoinDigitA.positions, prejoinDigitA.indices, 0.030);
  // Prejoin digitA at X=18 mm stays in Z < 0 (around -1.05 mm), whereas at X=30 mm its cubic bulge crosses Z > 0!
  assert.ok(
    prejoinSlice18.maxZMm < -0.5,
    `expected prejoin digitA at X=18 mm to stay < -0.5 mm, got ${prejoinSlice18.maxZMm.toFixed(3)} mm`,
  );
  assert.ok(
    prejoinSlice30.maxZMm > 0.5,
    `expected prejoin digitA cubic bulge at X=30 mm to cross Z > +0.5 mm, got ${prejoinSlice30.maxZMm.toFixed(3)} mm`,
  );
  const finalBulgeSlice18 = sliceMeshAtX(bulgingWeb.control.positions, bulgingWeb.control.indices, 0.018);
  const finalBulgeSlice30 = sliceMeshAtX(bulgingWeb.control.positions, bulgingWeb.control.indices, 0.030);
  assert.equal(finalBulgeSlice18.loopCount, 2, "bulging control still has 2 separate loops at X=18 mm");
  assert.equal(finalBulgeSlice30.loopCount, 1, "bulging control fuses into 1 bridged loop at X=30 mm");
  assert.equal(bulgingWeb.control.stageReport.eulerCharacteristic, 0, "bulging cubic shaft bridges to Euler=0");
  assert.equal(bulgingWeb.control.contactReport.passageClosure, true);
  assert.equal(bulgingWeb.control.contactReport.geometricCrossing, true);
  assert.equal(bulgingWeb.control.qualified, false);

  // #9091: measure actual mesh coordinates of 1-quad-wall digitWeb subdivision cage (Euler=2 yet crossing!).
  const cageDigitAMedialZMm: number = bulgingWeb.subdivisionCage.positions[3 * 39 + 2]! * 1000;
  const cageDigitBMedialZMm: number = bulgingWeb.subdivisionCage.positions[3 * 43 + 2]! * 1000;
  assert.equal(bulgingWeb.subdivisionCage.stageReport.eulerCharacteristic, 2);
  assert.ok(
    cageDigitAMedialZMm > 2.5 && cageDigitAMedialZMm < 3.6,
    `expected digitA medial face center Z near +3.132 mm, got ${cageDigitAMedialZMm.toFixed(3)} mm`,
  );
  assert.ok(
    cageDigitBMedialZMm < -2.5 && cageDigitBMedialZMm > -3.6,
    `expected digitB medial face center Z near -3.132 mm, got ${cageDigitBMedialZMm.toFixed(3)} mm`,
  );
  assert.equal(bulgingWeb.subdivisionCage.contactReport.geometricCrossing, true);
  assert.equal(bulgingWeb.subdivisionCage.contactReport.inadequateClearance, true);
  assert.ok(bulgingWeb.subdivisionCage.stageReport.selfIntersections > 0);
  assert.equal(bulgingWeb.subdivisionCage.qualified, false);

  assertTopologyPasses(bulgingWeb.directPatch, "digitWeb/directPatch");
  assert.ok(
    (bulgingWeb.directPatch.contactReport.measuredMinGapMm ?? 0) >= 2.099,
    `digitWeb directPatch gap=${bulgingWeb.directPatch.contactReport.measuredMinGapMm}`,
  );

  // 5. #9090 tip-constrained digitWeb shaft control on the exact same 7 mm radius and 2.1 mm gap law:
  const constrainedFixture = buildHumanJunctionFixtures("digitWeb", "average", {
    constrainDigitCap: true,
  });
  const constrainedWeb = evaluateHumanJunctionTrial(constrainedFixture);
  const prejoinClean30 = buildHumanSurface("digitA", { digitA: constrainedFixture.sketches.digitA! });
  const prejoinCleanSlice30 = sliceMeshAtX(prejoinClean30.positions, prejoinClean30.indices, 0.030);
  assert.ok(
    prejoinCleanSlice30.maxZMm < -0.8,
    `expected tip-constrained prejoin digitA at X=30 mm < -0.8 mm, got ${prejoinCleanSlice30.maxZMm.toFixed(3)} mm`,
  );
  for (const xM of [0.018, 0.02, 0.023, 0.028, 0.03, 0.034]) {
    const sl = sliceMeshAtX(constrainedWeb.control.positions, constrainedWeb.control.indices, xM);
    assert.equal(sl.loopCount, 2, `constrained control should keep 2 loops at X=${(xM * 1000).toFixed(0)} mm`);
    assert.ok(
      (sl.signedGapMm ?? 0) > 1.5,
      `constrained control gap at X=${(xM * 1000).toFixed(0)} mm was ${sl.signedGapMm}`,
    );
  }
  assert.equal(constrainedWeb.control.stageReport.eulerCharacteristic, 2);
  assert.equal(constrainedWeb.control.contactReport.missingOwner, false);
  assert.equal(constrainedWeb.control.contactReport.passageClosure, false);
  assert.equal(constrainedWeb.control.contactReport.geometricCrossing, false);
  assert.equal(constrainedWeb.control.contactReport.distalCrossOwnerEdges, 0);

  // 6. Like-for-like work accounting fields are populated without mixing units.
  assert.equal(limbRefined.directPatch.work.contourRestarts, 0);
  assert.ok(limbRefined.directPatch.work.surfaceEvaluations > 0);
  assert.ok(limbRefined.subdivisionCage.work.limitFitIterations > 0);
  assert.equal(limbRefined.control.work.surfaceEvaluations, 0);
});

test("anthropometric builds preserve 30 mm probe, connectivity, edit locality and asymmetric digit lengths", (): void => {
  const variants: readonly HumanJunctionBuildVariant[] = [
    "average",
    "thin",
    "broad",
    "shortNeck",
    "asymmetric",
  ];
  const baseFixture = buildHumanJunctionFixtures("shoulderTrunk", "average");
  const baseTrial = evaluateHumanJunctionTrial(baseFixture);

  for (const variant of variants) {
    const fixture = buildHumanJunctionFixtures("shoulderTrunk", variant);
    const trial = evaluateHumanJunctionTrial(fixture);
    assertTopologyPasses(trial.control, `shoulder/${variant}/control`);
    assertTopologyPasses(trial.directPatch, `shoulder/${variant}/directPatch`);
    assert.equal(trial.directPatch.vertexCount, baseTrial.directPatch.vertexCount, `directPatch V ${variant}`);
    assert.deepEqual(trial.directPatch.indices, baseTrial.directPatch.indices, `directPatch indices ${variant}`);
    assert.equal(trial.subdivisionCage.vertexCount, baseTrial.subdivisionCage.vertexCount, `cage V ${variant}`);
    assert.deepEqual(trial.subdivisionCage.indices, baseTrial.subdivisionCage.indices, `cage indices ${variant}`);

    // Preserve the original 30 mm arm probe control across every variant (including broad).
    if (variant !== "broad") {
      assertTopologyPasses(trial.subdivisionCage, `shoulder/${variant}/cage`);
    } else {
      assert.equal(trial.subdivisionCage.stageReport.openEdges, 0);
      assert.equal(trial.subdivisionCage.stageReport.reversedFaces, 0);
      assert.equal(trial.subdivisionCage.stageReport.selfIntersections, 0);
    }

    if (variant === "asymmetric" && fixture.unchangedRegionBoxM !== undefined) {
      const directDriftMm: number = maxDriftInsideBoxMm(
        baseTrial.directPatch.positions,
        trial.directPatch.positions,
        fixture.unchangedRegionBoxM,
      );
      assert.equal(directDriftMm, 0, `expected zero left-side drift on directPatch, got ${directDriftMm} mm`);
      const cageDriftMm: number = maxDriftInsideBoxMm(
        baseTrial.subdivisionCage.positions,
        trial.subdivisionCage.positions,
        [-0.1, -0.1, -0.2, 0.1, 0.1, -0.06],
      );
      assert.ok(cageDriftMm < 0.5, `excessive remote drift on subdivisionCage: ${cageDriftMm} mm`);
    }
  }

  // #9089 asymmetric digitWeb (digitA=36 mm, digitB=28 mm): reflection-proof fix preserves distinct digitB tip length.
  const asymWeb = evaluateHumanJunctionTrial(
    buildHumanJunctionFixtures("digitWeb", "asymmetric", { constrainDigitCap: true }),
  );
  let maxXLeft: number = -Infinity;
  let maxXRight: number = -Infinity;
  for (let v: number = 0; v < asymWeb.control.positions.length / 3; ++v) {
    const x: number = asymWeb.control.positions[3 * v]!;
    const z: number = asymWeb.control.positions[3 * v + 2]!;
    if (z < -0.002 && x > maxXLeft) maxXLeft = x;
    if (z > 0.002 && x > maxXRight) maxXRight = x;
  }
  assert.ok(
    maxXLeft > 0.035 && maxXRight < 0.032,
    `expected asymmetric tips digitA~36 mm, digitB~28 mm; got left=${(maxXLeft * 1000).toFixed(2)} mm, right=${(maxXRight * 1000).toFixed(2)} mm`,
  );
});

test("reciprocal contact controls (#9091), grazing overshoot, honest fallback, blocked/permuted opening and failed fit", (): void => {
  // 1. Grazing shoulder contact records honest whole-control fallback with declared support box.
  const grazingShoulder = buildHumanJunctionFixtures("shoulderTrunk", "grazingContact");
  const grazingTrial = evaluateHumanJunctionTrial(grazingShoulder);
  assert.equal(grazingTrial.directPatch.usedFallback, true);
  assert.equal(grazingTrial.directPatch.fallbackMode, "whole-control");
  assert.deepEqual(
    grazingTrial.directPatch.fallbackSupportBoxM,
    grazingShoulder.fallbackTrigger!.supportBoxM,
  );
  assertTopologyPasses(grazingTrial.directPatch, "grazingShoulder/whole-control");

  // 2. Grazing digitWeb (0.4 mm gap): cage crosses to ~-4.063 mm on digitB medial center and is REJECTED.
  const grazingWeb = buildHumanJunctionFixtures("digitWeb", "grazingContact");
  const webTrial = evaluateHumanJunctionTrial(grazingWeb);
  const grazingDigitBZMm: number = webTrial.subdivisionCage.positions[3 * 43 + 2]! * 1000;
  assert.ok(
    grazingDigitBZMm < -3.5 && grazingDigitBZMm > -4.6,
    `expected grazing digitB medial center Z near -4.063 mm, got ${grazingDigitBZMm.toFixed(3)} mm`,
  );
  assert.equal(webTrial.subdivisionCage.contactReport.geometricCrossing, true);
  assert.equal(webTrial.subdivisionCage.qualified, false);
  assert.equal(webTrial.directPatch.usedFallback, true);
  assert.equal(webTrial.directPatch.fallbackMode, "whole-control");

  // 3. #9091 Reciprocal control A (crossed triangles with distinct physical IDs) vs B (relabeled intact geometry).
  const baseWebFixture = buildHumanJunctionFixtures("digitWeb", "average");
  const cleanDirect = evaluateHumanJunctionTrial(baseWebFixture).directPatch;
  assert.equal(cleanDirect.contactReport.missingOwner, false);
  assert.equal(cleanDirect.contactReport.geometricCrossing, false);

  const crossedFixture = {
    ...baseWebFixture,
    directPatch: {
      ...baseWebFixture.directPatch,
      curves: baseWebFixture.directPatch.curves.map((curve) => ({
        ...curve,
        positions: curve.positions.map(([x, y, z]): [number, number, number] =>
          x > 0.015 && z < 0 && z > -0.002 ? [x, y, 0.002] : [x, y, z],
        ),
      })),
    },
  };
  const crossedRes = evaluateHumanJunctionTrial(crossedFixture).directPatch;
  assert.equal(crossedRes.contactReport.missingOwner, false);
  assert.equal(crossedRes.contactReport.physicalAlias, false);
  assert.equal(crossedRes.contactReport.geometricCrossing, true);
  assert.equal(crossedRes.contactReport.inadequateClearance, true);
  assert.equal(crossedRes.qualified, false);

  const relabeledFixture = {
    ...baseWebFixture,
    directPatch: {
      ...baseWebFixture.directPatch,
      patches: baseWebFixture.directPatch.patches.map((p) =>
        p.owner === 2 ? { ...p, owner: 1 } : p,
      ),
    },
  };
  const relabeledRes = evaluateHumanJunctionTrial(relabeledFixture).directPatch;
  assert.equal(relabeledRes.contactReport.missingOwner, true);
  assert.equal(relabeledRes.qualified, false);

  // 4. Changed facial aperture preserves ordered rim and zero drift on unchanged back cheek.
  const baseFace = buildHumanJunctionFixtures("facialAperture", "average");
  const editedFace = buildHumanJunctionFixtures("facialAperture", "changedOpening");
  const baseFaceTrial = evaluateHumanJunctionTrial(baseFace);
  const editedFaceTrial = evaluateHumanJunctionTrial(editedFace);
  assertTopologyPasses(editedFaceTrial.directPatch, "changedOpening/directPatch");
  assertTopologyPasses(editedFaceTrial.subdivisionCage, "changedOpening/cage");
  const backCheekDriftMm: number = maxDriftInsideBoxMm(
    baseFaceTrial.directPatch.positions,
    editedFaceTrial.directPatch.positions,
    editedFace.unchangedRegionBoxM!,
  );
  assert.equal(backCheekDriftMm, 0, `back cheek drifted ${backCheekDriftMm} mm on directPatch`);

  // 5. Permuted rim and blocked passage (with intact back shell) negative controls caught by #9073 opening witness.
  const origOpening = baseFace.stageSpec.openings![0]!;
  const origRim = origOpening.orderedRim!;
  const permutedReport = inspectHumanStageMesh("outerSkin", baseFaceTrial.directPatch, {
    ...baseFace.stageSpec,
    openings: [
      {
        ...origOpening,
        orderedRim: [origRim[0]!, origRim[2]!, origRim[1]!, origRim[3]!],
      },
    ],
  });
  assert.ok(
    permutedReport.findings.some((f) => f.kind === "rimOrder"),
    "expected permuted rim order to fail hardened rimOrder witness",
  );
  // Plug the opening right at frontX - 0.5 mm while keeping the intact pocket floor and back shell behind it.
  const plugBaseV: number = baseFaceTrial.directPatch.positions.length / 3;
  const pluggedPositions: Float64Array = new Float64Array(
    baseFaceTrial.directPatch.positions.length + 12,
  );
  pluggedPositions.set(baseFaceTrial.directPatch.positions);
  for (let k: number = 0; k < 4; ++k) {
    pluggedPositions[3 * (plugBaseV + k)] = origRim[k]![0] - 0.0005;
    pluggedPositions[3 * (plugBaseV + k) + 1] = origRim[k]![1];
    pluggedPositions[3 * (plugBaseV + k) + 2] = origRim[k]![2];
  }
  const pluggedIndices: Uint32Array = new Uint32Array(baseFaceTrial.directPatch.indices.length + 6);
  pluggedIndices.set(baseFaceTrial.directPatch.indices);
  pluggedIndices.set(
    [plugBaseV, plugBaseV + 1, plugBaseV + 2, plugBaseV, plugBaseV + 2, plugBaseV + 3],
    baseFaceTrial.directPatch.indices.length,
  );
  const blockedReport = inspectHumanStageMesh(
    "outerSkin",
    { positions: pluggedPositions, indices: pluggedIndices },
    { ...baseFace.stageSpec, expectClosed: false, checkSelfIntersections: false, expectedEuler: undefined },
  );
  assert.ok(
    blockedReport.findings.some((f) => f.kind === "lostOpening"),
    "expected plugged passage with intact back shell to fail hardened first-hit lostOpening witness",
  );

  // 6. Failed subdivision-cage limit fit is explicitly rejected rather than accepted silently.
  const impossibleCage = {
    ...baseFace,
    subdivisionCage: {
      ...baseFace.subdivisionCage,
      maxIterations: 1,
      tolerance: 1e-12,
    },
  };
  const failedTrial = evaluateHumanJunctionTrial(impossibleCage);
  assert.equal(failedTrial.subdivisionCage.fitConverged, false);
  assert.equal(failedTrial.subdivisionCage.qualified, false);
  assert.ok(failedTrial.subdivisionCage.rejectionReasons.some((r) => r.startsWith("limitFit:")));
});

test("multi-ring curved candidates fix digitWeb cage crossing, grazing 0.4 mm gap, broad 30 mm probe and curved-law parity", (): void => {
  const failures: string[] = [];
  const summary: Record<string, unknown> = {};
  const recordCheck = (res: IHumanJunctionTrialResult, label: string): void => {
    summary[label] = {
      qualified: res.qualified,
      maxErrMm: Number(res.maxHeldOutErrorMm.toFixed(3)),
      lawResMm: Number(res.maxLawResidualMm.toFixed(3)),
      gapMm: res.contactReport.measuredMinGapMm === null ? null : Number(res.contactReport.measuredMinGapMm.toFixed(3)),
      euler: res.stageReport.eulerCharacteristic,
      selfInt: res.stageReport.selfIntersections,
      rejections: res.rejectionReasons,
    };
    if (!res.qualified) failures.push(`${label}: ${res.rejectionReasons.join("; ")}`);
  };

  // 1. Multi-ring curved digitWeb (average, 2.1 mm gap)
  const curvedWeb = evaluateHumanJunctionTrial(
    buildHumanJunctionFixtures("digitWeb", "average", {
      constrainDigitCap: true,
      layoutMode: "multi-ring-curved",
    }),
  );
  recordCheck(curvedWeb.directPatch, "curvedDigitWeb/directPatch");
  recordCheck(curvedWeb.subdivisionCage, "curvedDigitWeb/cage");
  if (curvedWeb.directPatch.maxHeldOutErrorMm >= 0.3)
    failures.push(`curvedDigitWeb/directPatch err=${curvedWeb.directPatch.maxHeldOutErrorMm}`);
  if (curvedWeb.subdivisionCage.maxHeldOutErrorMm >= 1.0)
    failures.push(`curvedDigitWeb/cage err=${curvedWeb.subdivisionCage.maxHeldOutErrorMm}`);

  // 2. Multi-ring curved grazing digitWeb (0.4 mm gap)
  const curvedGrazingWeb = evaluateHumanJunctionTrial(
    buildHumanJunctionFixtures("digitWeb", "grazingContact", {
      constrainDigitCap: true,
      layoutMode: "multi-ring-curved",
    }),
  );
  if (curvedGrazingWeb.directPatch.usedFallback)
    failures.push("curvedGrazingWeb/directPatch unexpectedly used fallback");
  recordCheck(curvedGrazingWeb.directPatch, "curvedGrazingWeb/directPatch");
  recordCheck(curvedGrazingWeb.subdivisionCage, "curvedGrazingWeb/cage");

  // 3. Multi-ring curved shoulderTrunk across all 5 builds (preserving 30 mm probe!)
  const variants: readonly HumanJunctionBuildVariant[] = [
    "average",
    "thin",
    "broad",
    "shortNeck",
    "asymmetric",
  ];
  const baseShoulder = evaluateHumanJunctionTrial(
    buildHumanJunctionFixtures("shoulderTrunk", "average", { layoutMode: "multi-ring-curved" }),
  );
  for (const variant of variants) {
    const fixture = buildHumanJunctionFixtures("shoulderTrunk", variant, {
      layoutMode: "multi-ring-curved",
    });
    const trial = evaluateHumanJunctionTrial(fixture);
    recordCheck(trial.directPatch, `curvedShoulder/${variant}/directPatch`);
    recordCheck(trial.subdivisionCage, `curvedShoulder/${variant}/cage`);
    assert.equal(trial.directPatch.vertexCount, baseShoulder.directPatch.vertexCount);
    assert.deepEqual(trial.directPatch.indices, baseShoulder.directPatch.indices);
    assert.equal(trial.subdivisionCage.vertexCount, baseShoulder.subdivisionCage.vertexCount);
    assert.deepEqual(trial.subdivisionCage.indices, baseShoulder.subdivisionCage.indices);
    if (variant === "asymmetric" && fixture.unchangedRegionBoxM !== undefined) {
      const driftMm: number = maxDriftInsideBoxMm(
        baseShoulder.directPatch.positions,
        trial.directPatch.positions,
        fixture.unchangedRegionBoxM,
      );
      if (driftMm !== 0) failures.push(`curvedShoulder asymmetric drift=${driftMm} mm`);
    }
  }

  // 4. Multi-ring curved facialAperture on shared elliptical law
  const curvedFaceBase = evaluateHumanJunctionTrial(
    buildHumanJunctionFixtures("facialAperture", "average", { layoutMode: "multi-ring-curved" }),
  );
  const curvedFaceEditedFixture = buildHumanJunctionFixtures("facialAperture", "changedOpening", {
    layoutMode: "multi-ring-curved",
  });
  const curvedFaceEdited = evaluateHumanJunctionTrial(curvedFaceEditedFixture);
  recordCheck(curvedFaceBase.control, "curvedFace/control");
  recordCheck(curvedFaceBase.directPatch, "curvedFace/directPatch");
  recordCheck(curvedFaceBase.subdivisionCage, "curvedFace/cage");
  recordCheck(curvedFaceEdited.directPatch, "curvedFace/edited/directPatch");
  recordCheck(curvedFaceEdited.subdivisionCage, "curvedFace/edited/cage");
  const faceDriftMm: number = maxDriftInsideBoxMm(
    curvedFaceBase.directPatch.positions,
    curvedFaceEdited.directPatch.positions,
    curvedFaceEditedFixture.unchangedRegionBoxM!,
  );
  if (faceDriftMm !== 0) failures.push(`curvedFace back-cheek drift=${faceDriftMm} mm`);

  assert.deepEqual(failures, [], `Multi-ring curved diagnostic round:\n${JSON.stringify(summary, null, 2)}`);
});
