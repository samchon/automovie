import {
  AutoMovieGeometryHermitePatch,
  AutoMovieGeometryMath,
  AutoMovieGeometrySubdivisionCage,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { buildHumanSurface } from "../../profile-loft/buildHumanSurface";
import { inspectHumanStageMesh } from "../stage-witness/inspectHumanStageMesh";
import type { IHumanJunctionFixture } from "./IHumanJunctionFixture";
import type { IHumanJunctionTrialResult } from "./IHumanJunctionTrialResult";

/**
 * Evaluate Control (existing loft composition), Candidate A (direct shared-boundary
 * Hermite patches with bounded implicit fallback) and Candidate B (procedural quad
 * control cage fitted on the Catmull-Clark limit surface) on one frozen fixture.
 */
export function evaluateHumanJunctionTrial(
  fixture: IHumanJunctionFixture,
): {
  readonly control: IHumanJunctionTrialResult;
  readonly directPatch: IHumanJunctionTrialResult;
  readonly subdivisionCage: IHumanJunctionTrialResult;
} {
  const control: IHumanJunctionTrialResult = runControl(fixture);
  const directPatch: IHumanJunctionTrialResult = runDirectPatch(fixture, control);
  const subdivisionCage: IHumanJunctionTrialResult = runSubdivisionCage(fixture);
  return { control, directPatch, subdivisionCage };
}

function runControl(fixture: IHumanJunctionFixture): IHumanJunctionTrialResult {
  const surface = buildHumanSurface(fixture.assembly, fixture.sketches);
  const vertCount: number = surface.positions.length / 3;
  const triCount: number = surface.indices.length / 3;
  const physicalVertices: Int32Array = Int32Array.from({ length: vertCount }, (_, i) => i);
  const stageReport = inspectHumanStageMesh(
    "outerSkin",
    { ...surface, physicalVertices },
    fixture.stageSpec,
  );
  const heldOut = measureHeldOutError(surface.positions, surface.indices, fixture.heldOutProbes);
  const interiorOk: boolean = checkInteriorControls(
    surface.positions,
    surface.indices,
    fixture.interiorControls,
  );
  const contactReport = checkContactMargins(
    surface.positions,
    surface.indices,
    surface.owners,
    surface.parts,
    physicalVertices,
    stageReport.eulerCharacteristic,
    fixture.independentContactPairs,
    fixture.directPatch.parts,
  );
  const chartOk: boolean = checkChartValidity(surface.charts);
  const rejectionReasons: string[] = collectRejections(
    stageReport.findings,
    contactReport,
    interiorOk,
    chartOk,
    true,
    0,
  );
  const allocatedBytes: number =
    surface.positions.byteLength +
    surface.normals.byteLength +
    surface.indices.byteLength +
    surface.owners.byteLength +
    surface.charts.byteLength;
  const contourRestarts: number = surface.contour?.restarts.length ?? 0;

  return {
    kind: fixture.kind,
    variant: fixture.variant,
    method: "control-loft",
    qualified: rejectionReasons.length === 0,
    rejectionReasons,
    usedFallback: false,
    fallbackMode: "none",
    fallbackSupportBoxM: null,
    stageReport,
    maxHeldOutErrorMm: heldOut.maxMm,
    rmsHeldOutErrorMm: heldOut.rmsMm,
    maxLawResidualMm: heldOut.maxLawResidualMm,
    interiorControlsValid: interiorOk,
    maxSmoothSeamAngleDeg: 0,
    maxSmoothTangentGapDeg: 0,
    maxExtraordinaryDihedralDeg: 0,
    extraordinaryVertexCount: 0,
    initialShrinkageMm: 0,
    finalLimitErrorMm: 0,
    fitIterations: 0,
    fitConverged: true,
    contactMarginsDistinct: contactReport.detail.length === 0,
    contactReport,
    chartMonotonic: chartOk,
    vertexCount: vertCount,
    triangleCount: triCount,
    work: {
      surfaceEvaluations: 0,
      limitFitIterations: 0,
      contourRestarts,
      contourClearRunsFound: surface.contour?.clearRunsFound ?? 0,
      contourClearRunsSpliced: surface.contour?.clearRunsSpliced ?? 0,
      contourCellsSkipped: surface.contour?.cellsSkipped ?? 0,
      vertexCount: vertCount,
      triangleCount: triCount,
      allocatedBytes,
    },
    allocatedBytes,
    contourRestarts,
    positions: surface.positions,
    indices: surface.indices,
    owners: surface.owners,
    charts: surface.charts,
    physicalVertices,
  };
}

function runDirectPatch(
  fixture: IHumanJunctionFixture,
  control: IHumanJunctionTrialResult,
): IHumanJunctionTrialResult {
  if (fixture.fallbackTrigger !== undefined) {
    return {
      ...control,
      method: "direct-patch",
      usedFallback: true,
      fallbackMode: fixture.fallbackTrigger.mode,
      fallbackSupportBoxM: fixture.fallbackTrigger.supportBoxM,
    };
  }
  const mesh = AutoMovieGeometryHermitePatch.evaluate(fixture.directPatch);
  const vertCount: number = mesh.positions.length / 3;
  const triCount: number = mesh.indices.length / 3;
  const stageReport = inspectHumanStageMesh("outerSkin", mesh, fixture.stageSpec);
  const heldOut = measureHeldOutError(mesh.positions, mesh.indices, fixture.heldOutProbes);
  const interiorOk: boolean = checkInteriorControls(
    mesh.positions,
    mesh.indices,
    fixture.interiorControls,
  );
  const contactReport = checkContactMargins(
    mesh.positions,
    mesh.indices,
    mesh.owners,
    mesh.parts,
    mesh.physicalVertices,
    stageReport.eulerCharacteristic,
    fixture.independentContactPairs,
    fixture.directPatch.parts,
  );
  const chartOk: boolean = checkChartValidity(mesh.charts);
  const rejectionReasons: string[] = collectRejections(
    stageReport.findings,
    contactReport,
    interiorOk,
    chartOk,
    true,
    mesh.foldedFaces,
  );
  return {
    kind: fixture.kind,
    variant: fixture.variant,
    method: "direct-patch",
    qualified: rejectionReasons.length === 0,
    rejectionReasons,
    usedFallback: false,
    fallbackMode: "none",
    fallbackSupportBoxM: null,
    stageReport,
    maxHeldOutErrorMm: heldOut.maxMm,
    rmsHeldOutErrorMm: heldOut.rmsMm,
    maxLawResidualMm: heldOut.maxLawResidualMm,
    interiorControlsValid: interiorOk,
    maxSmoothSeamAngleDeg: mesh.maxSmoothSeamAngleDeg,
    maxSmoothTangentGapDeg: mesh.maxSmoothTangentGapDeg,
    maxExtraordinaryDihedralDeg: 0,
    extraordinaryVertexCount: 0,
    initialShrinkageMm: 0,
    finalLimitErrorMm: 0,
    fitIterations: 0,
    fitConverged: true,
    contactMarginsDistinct: contactReport.detail.length === 0,
    contactReport,
    chartMonotonic: chartOk,
    vertexCount: vertCount,
    triangleCount: triCount,
    work: {
      surfaceEvaluations: mesh.evaluations,
      limitFitIterations: 0,
      contourRestarts: 0,
      contourClearRunsFound: 0,
      contourClearRunsSpliced: 0,
      contourCellsSkipped: 0,
      vertexCount: vertCount,
      triangleCount: triCount,
      allocatedBytes: mesh.allocatedBytes,
    },
    allocatedBytes: mesh.allocatedBytes,
    contourRestarts: 0,
    positions: mesh.positions,
    indices: mesh.indices,
    owners: mesh.owners,
    charts: mesh.charts,
    physicalVertices: mesh.physicalVertices,
  };
}

function runSubdivisionCage(fixture: IHumanJunctionFixture): IHumanJunctionTrialResult {
  const mesh = AutoMovieGeometrySubdivisionCage.evaluate(fixture.subdivisionCage);
  const vertCount: number = mesh.positions.length / 3;
  const triCount: number = mesh.indices.length / 3;
  const stageReport = inspectHumanStageMesh("outerSkin", mesh, fixture.stageSpec);
  const heldOut = measureHeldOutError(mesh.positions, mesh.indices, fixture.heldOutProbes);
  const interiorOk: boolean = checkInteriorControls(
    mesh.positions,
    mesh.indices,
    fixture.interiorControls,
  );
  const contactReport = checkContactMargins(
    mesh.positions,
    mesh.indices,
    mesh.owners,
    mesh.parts,
    mesh.physicalVertices,
    stageReport.eulerCharacteristic,
    fixture.independentContactPairs,
    fixture.subdivisionCage.parts,
  );
  const chartOk: boolean = checkChartValidity(mesh.charts);
  const rejectionReasons: string[] = collectRejections(
    stageReport.findings,
    contactReport,
    interiorOk,
    chartOk,
    mesh.converged,
    mesh.foldedFaces,
  );
  return {
    kind: fixture.kind,
    variant: fixture.variant,
    method: "subdivision-cage",
    qualified: rejectionReasons.length === 0,
    rejectionReasons,
    usedFallback: false,
    fallbackMode: "none",
    fallbackSupportBoxM: null,
    stageReport,
    maxHeldOutErrorMm: heldOut.maxMm,
    rmsHeldOutErrorMm: heldOut.rmsMm,
    maxLawResidualMm: heldOut.maxLawResidualMm,
    interiorControlsValid: interiorOk,
    maxSmoothSeamAngleDeg: 0,
    maxSmoothTangentGapDeg: 0,
    maxExtraordinaryDihedralDeg: mesh.maxExtraordinaryDihedralDeg,
    extraordinaryVertexCount: mesh.extraordinaryVertices.count,
    initialShrinkageMm: 1000 * mesh.initialShrinkage,
    finalLimitErrorMm: 1000 * mesh.finalLimitError,
    fitIterations: mesh.iterations,
    fitConverged: mesh.converged,
    contactMarginsDistinct: contactReport.detail.length === 0,
    contactReport,
    chartMonotonic: chartOk,
    vertexCount: vertCount,
    triangleCount: triCount,
    work: {
      surfaceEvaluations: mesh.evaluations,
      limitFitIterations: mesh.iterations,
      contourRestarts: 0,
      contourClearRunsFound: 0,
      contourClearRunsSpliced: 0,
      contourCellsSkipped: 0,
      vertexCount: vertCount,
      triangleCount: triCount,
      allocatedBytes: mesh.allocatedBytes,
    },
    allocatedBytes: mesh.allocatedBytes,
    contourRestarts: 0,
    positions: mesh.positions,
    indices: mesh.indices,
    owners: mesh.owners,
    charts: mesh.charts,
    physicalVertices: mesh.physicalVertices,
  };
}

function measureHeldOutError(
  positions: Float64Array,
  indices: Uint32Array,
  probes: IHumanJunctionFixture["heldOutProbes"],
): {
  readonly maxMm: number;
  readonly rmsMm: number;
  readonly maxLawResidualMm: number;
} {
  if (probes.length === 0) return { maxMm: 0, rmsMm: 0, maxLawResidualMm: 0 };
  const triCount: number = indices.length / 3;
  let maxMm: number = 0;
  let maxLawResidualMm: number = 0;
  let sumSq: number = 0;
  for (const probe of probes) {
    let bestDist: number = Infinity;
    let bestClosest: AutoMovieVector3Tuple = probe.point;
    for (let t: number = 0; t < triCount; ++t) {
      const hit = pointTriangleClosest(
        probe.point,
        positions,
        indices[3 * t]!,
        indices[3 * t + 1]!,
        indices[3 * t + 2]!,
      );
      if (hit.dist < bestDist) {
        bestDist = hit.dist;
        bestClosest = hit.closest;
      }
    }
    const errMm: number = 1000 * bestDist;
    const residualMm: number = 1000 * Math.abs(probe.exactSignedDistance(bestClosest));
    if (errMm > maxMm) maxMm = errMm;
    if (residualMm > maxLawResidualMm) maxLawResidualMm = residualMm;
    sumSq += errMm * errMm;
  }
  return { maxMm, rmsMm: Math.sqrt(sumSq / probes.length), maxLawResidualMm };
}

function checkInteriorControls(
  positions: Float64Array,
  indices: Uint32Array,
  controls: IHumanJunctionFixture["interiorControls"],
): boolean {
  if (!controls || controls.length === 0) return true;
  const triCount: number = indices.length / 3;
  for (const control of controls) {
    if (!(control.exactSignedDistance(control.point) < 0)) return false;
    let bestDist: number = Infinity;
    for (let t: number = 0; t < triCount; ++t) {
      const hit = pointTriangleClosest(
        control.point,
        positions,
        indices[3 * t]!,
        indices[3 * t + 1]!,
        indices[3 * t + 2]!,
      );
      if (hit.dist < bestDist) bestDist = hit.dist;
    }
    if (1000 * bestDist < control.minClearanceMm) return false;
  }
  return true;
}

/** Exact Euclidean distance and closest point on triangle `(a, b, c)` (Ericson §5.1.5). */
function pointTriangleClosest(
  p: AutoMovieVector3Tuple,
  positions: Float64Array,
  ia: number,
  ib: number,
  ic: number,
): { readonly dist: number; readonly closest: AutoMovieVector3Tuple } {
  const ax: number = positions[3 * ia]!;
  const ay: number = positions[3 * ia + 1]!;
  const az: number = positions[3 * ia + 2]!;
  const bx: number = positions[3 * ib]!;
  const by: number = positions[3 * ib + 1]!;
  const bz: number = positions[3 * ib + 2]!;
  const cx: number = positions[3 * ic]!;
  const cy: number = positions[3 * ic + 1]!;
  const cz: number = positions[3 * ic + 2]!;

  const abx: number = bx - ax;
  const aby: number = by - ay;
  const abz: number = bz - az;
  const acx: number = cx - ax;
  const acy: number = cy - ay;
  const acz: number = cz - az;
  const apx: number = p[0] - ax;
  const apy: number = p[1] - ay;
  const apz: number = p[2] - az;

  const d1: number = abx * apx + aby * apy + abz * apz;
  const d2: number = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) {
    return { dist: AutoMovieGeometryMath.hypot(apx, apy, apz), closest: [ax, ay, az] };
  }

  const bpx: number = p[0] - bx;
  const bpy: number = p[1] - by;
  const bpz: number = p[2] - bz;
  const d3: number = abx * bpx + aby * bpy + abz * bpz;
  const d4: number = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) {
    return { dist: AutoMovieGeometryMath.hypot(bpx, bpy, bpz), closest: [bx, by, bz] };
  }

  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v: number = d1 / (d1 - d3);
    const qx: number = ax + v * abx;
    const qy: number = ay + v * aby;
    const qz: number = az + v * abz;
    return {
      dist: AutoMovieGeometryMath.hypot(p[0] - qx, p[1] - qy, p[2] - qz),
      closest: [qx, qy, qz],
    };
  }

  const cpx: number = p[0] - cx;
  const cpy: number = p[1] - cy;
  const cpz: number = p[2] - cz;
  const d5: number = abx * cpx + aby * cpy + abz * cpz;
  const d6: number = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) {
    return { dist: AutoMovieGeometryMath.hypot(cpx, cpy, cpz), closest: [cx, cy, cz] };
  }

  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w: number = d2 / (d2 - d6);
    const qx: number = ax + w * acx;
    const qy: number = ay + w * acy;
    const qz: number = az + w * acz;
    return {
      dist: AutoMovieGeometryMath.hypot(p[0] - qx, p[1] - qy, p[2] - qz),
      closest: [qx, qy, qz],
    };
  }

  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w: number = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const qx: number = bx + w * (cx - bx);
    const qy: number = by + w * (cy - by);
    const qz: number = bz + w * (cz - bz);
    return {
      dist: AutoMovieGeometryMath.hypot(p[0] - qx, p[1] - qy, p[2] - qz),
      closest: [qx, qy, qz],
    };
  }

  const denom: number = 1 / (va + vb + vc);
  const v: number = vb * denom;
  const w: number = vc * denom;
  const qx: number = ax + abx * v + acx * w;
  const qy: number = ay + aby * v + acy * w;
  const qz: number = az + abz * v + acz * w;
  return {
    dist: AutoMovieGeometryMath.hypot(p[0] - qx, p[1] - qy, p[2] - qz),
    closest: [qx, qy, qz],
  };
}

function checkContactMargins(
  positions: Float64Array,
  indices: Uint32Array,
  owners: Int32Array,
  meshParts: readonly string[],
  physicalVertices: Int32Array,
  eulerCharacteristic: number,
  pairs: IHumanJunctionFixture["independentContactPairs"],
  specParts: readonly string[],
): IHumanJunctionTrialResult["contactReport"] {
  if (!pairs || pairs.length === 0) {
    return {
      missingOwner: false,
      physicalAlias: false,
      geometricCrossing: false,
      passageClosure: false,
      inadequateClearance: false,
      measuredMinGapMm: null,
      distalCrossOwnerEdges: 0,
      ownerAVertices: 0,
      ownerBVertices: 0,
      detail: "",
    };
  }
  let missingOwner: boolean = false;
  let physicalAlias: boolean = false;
  let geometricCrossing: boolean = false;
  let passageClosure: boolean = false;
  let inadequateClearance: boolean = false;
  let measuredMinGapMm: number | null = null;
  let distalCrossOwnerEdges: number = 0;
  let ownerAVertices: number = 0;
  let ownerBVertices: number = 0;
  const issues: string[] = [];

  for (const pair of pairs) {
    const nameA: string = specParts[pair.ownerA] ?? String(pair.ownerA);
    const nameB: string = specParts[pair.ownerB] ?? String(pair.ownerB);
    const idxA: number = meshParts.indexOf(nameA);
    const idxB: number = meshParts.indexOf(nameB);
    const idsA: Set<number> = new Set();
    let countA: number = 0;
    let countB: number = 0;
    let maxZA: number = -Infinity;
    let minZB: number = Infinity;

    if (idxA < 0 || idxB < 0) {
      missingOwner = true;
      issues.push(`missing part ${nameA}/${nameB} in [${meshParts.join(",")}]`);
    } else {
      for (let v: number = 0; v < owners.length; ++v) {
        if (owners[v] === idxA) {
          ++countA;
          idsA.add(physicalVertices[v]!);
          if (positions[3 * v]! >= pair.distalFromX) {
            const z: number = positions[3 * v + 2]!;
            if (z > maxZA) maxZA = z;
            if (z > pair.dividingPlaneZ + 1e-6) geometricCrossing = true;
          }
        }
      }
      for (let v: number = 0; v < owners.length; ++v) {
        if (owners[v] !== idxB) continue;
        ++countB;
        if (idsA.has(physicalVertices[v]!)) physicalAlias = true;
        if (positions[3 * v]! >= pair.distalFromX) {
          const z: number = positions[3 * v + 2]!;
          if (z < minZB) minZB = z;
          if (z < pair.dividingPlaneZ - 1e-6) geometricCrossing = true;
        }
      }
      ownerAVertices += countA;
      ownerBVertices += countB;
      if (countA === 0 || countB === 0) {
        missingOwner = true;
        issues.push(`empty owner vertices (${nameA}=${countA}, ${nameB}=${countB})`);
      }
      if (physicalAlias) {
        issues.push(`${nameA} and ${nameB} share physical vertex IDs`);
      }

      // Count mesh edges bridging distal ownerA and distal ownerB outside intentional web root.
      const seenBridgeEdges: Set<string> = new Set();
      const triCount: number = indices.length / 3;
      for (let t: number = 0; t < triCount; ++t) {
        const i0: number = indices[3 * t]!;
        const i1: number = indices[3 * t + 1]!;
        const i2: number = indices[3 * t + 2]!;
        const edges: readonly (readonly [number, number])[] = [[i0, i1], [i1, i2], [i2, i0]];
        for (const [u, w] of edges) {
          if (positions[3 * u]! < pair.distalFromX || positions[3 * w]! < pair.distalFromX) continue;
          const ou: number = owners[u]!;
          const ow: number = owners[w]!;
          if ((ou === idxA && ow === idxB) || (ou === idxB && ow === idxA)) {
            const lo: number = u < w ? u : w;
            const hi: number = u < w ? w : u;
            seenBridgeEdges.add(`${lo}:${hi}`);
          }
        }
      }
      distalCrossOwnerEdges += seenBridgeEdges.size;
      if (seenBridgeEdges.size > 0) {
        passageClosure = true;
        issues.push(`${seenBridgeEdges.size} distal cross-owner bridging edges between ${nameA} and ${nameB}`);
      }
      if (maxZA > -Infinity && minZB < Infinity) {
        const gapMm: number = (minZB - maxZA) * 1000;
        measuredMinGapMm = measuredMinGapMm === null ? gapMm : Math.min(measuredMinGapMm, gapMm);
        if (gapMm < 0) geometricCrossing = true;
        if (gapMm < pair.minGapMm - 1e-6) {
          inadequateClearance = true;
          issues.push(
            `distal clearance ${gapMm.toFixed(3)} mm < required ${pair.minGapMm.toFixed(3)} mm (${nameA} maxZ=${(maxZA * 1000).toFixed(3)} mm, ${nameB} minZ=${(minZB * 1000).toFixed(3)} mm)`,
          );
        }
      } else if (countA > 0 && countB > 0) {
        inadequateClearance = true;
        issues.push(`no distal samples for ${nameA}/${nameB} past X=${(pair.distalFromX * 1000).toFixed(1)} mm`);
      }
    }

    if (eulerCharacteristic !== pair.expectedEuler) {
      passageClosure = true;
      issues.push(
        `passage topology Euler=${eulerCharacteristic} (expected ${pair.expectedEuler})`,
      );
    }
    if (geometricCrossing) {
      issues.push(`${nameA}/${nameB} crossed dividing plane Z=${(pair.dividingPlaneZ * 1000).toFixed(3)} mm`);
    }
  }

  return {
    missingOwner,
    physicalAlias,
    geometricCrossing,
    passageClosure,
    inadequateClearance,
    measuredMinGapMm,
    distalCrossOwnerEdges,
    ownerAVertices,
    ownerBVertices,
    detail: issues.join("; "),
  };
}

function checkChartValidity(charts: Float64Array): boolean {
  for (let i: number = 0; i < charts.length; ++i) {
    const v: number = charts[i]!;
    if (!(v >= -1000 && v <= 1000)) return false;
  }
  return true;
}

function collectRejections(
  stageFindings: readonly { readonly kind: string; readonly detail: string }[],
  contactReport: IHumanJunctionTrialResult["contactReport"],
  interiorControlsValid: boolean,
  chartOk: boolean,
  converged: boolean,
  foldedFaces: number,
): string[] {
  const reasons: string[] = stageFindings.map((f) => `${f.kind}: ${f.detail}`);
  if (contactReport.detail.length > 0) reasons.push(`contactMargins: ${contactReport.detail}`);
  if (!interiorControlsValid) reasons.push("interiorControls: surface collapsed onto interior centerline");
  if (!chartOk) reasons.push("charts: out-of-range chart coordinates");
  if (!converged) reasons.push("limitFit: subdivision cage limit-surface fit failed to converge");
  if (foldedFaces > 0) reasons.push(`foldedFaces: ${foldedFaces} degenerate or inverted faces`);
  return reasons;
}
