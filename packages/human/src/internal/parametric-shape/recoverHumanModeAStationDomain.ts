import type {
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import type { IHumanModeAMaster } from "./IHumanModeAMaster";
import type { IHumanModeAStationDomain } from "./IHumanModeAStationDomain";

/**
 * Recover an owner's observed millimetre station domain `[minimum, maximum]`
 * directly from normalized `[0, 1]` skin coordinates, realized vertex
 * positions, and the owner's reference axis (#5154).
 *
 * Mathematical basis (`Derived`):
 * - Every untrimmed loft vertex on a wall family lies in its reference section
 *   plane `(P_0(v) - o_0(s_v)) . w_0(s_v) = 0` with `w_0 = u_0 x v_0`, and
 *   its stored normalized station satisfies `s_v = minimum + u_v * (maximum - minimum)`.
 * - Sampling a stratified subset of the owner's vertices, projecting each onto
 *   `reference` within `searchDomain` via bracketed bisection, and fitting the
 *   affine relation `s_v = a + b u_v` with two trimmed-inlier least-squares
 *   passes recovers exact `[minimum, maximum]` bounds even when faces were
 *   trimmed/cut (e.g. `#5146` master LOD) and boundary vertices carry small
 *   out-of-plane remainders `f_w`.
 *
 * @param master Fixed master mesh carrying metres positions and `[0, 1]` stations.
 * @param ownerName Surface owner name present in `master.owners`.
 * @param reference Reference family axis in millimetres.
 * @param searchDomain Analytic bracket containing the owner's surviving stations, mm.
 * @returns Recovered observed `[minimum, maximum]` station domain in mm.
 */
export function recoverHumanModeAStationDomain(
  master: IHumanModeAMaster,
  ownerName: string,
  reference: IAutoMovieViewAxis.IAxis,
  searchDomain: IHumanModeAStationDomain,
  precomputedOwnerVertices?: readonly number[],
): IHumanModeAStationDomain {
  if (searchDomain.maximum < searchDomain.minimum)
    throw new Error(
      "station domain recovery requires a non-inverted searchDomain for " +
        ownerName,
    );
  const ownerIndex: number = master.owners.indexOf(ownerName);
  if (ownerIndex < 0)
    return { minimum: searchDomain.minimum, maximum: searchDomain.maximum };
  const vertexCount: number = master.positions.length / 3;
  let ownerVertices: readonly number[];
  let minUIndex: number = -1;
  let maxUIndex: number = -1;
  let minU: number = Infinity;
  let maxU: number = -Infinity;
  if (precomputedOwnerVertices !== undefined) {
    ownerVertices = precomputedOwnerVertices;
    for (let i: number = 0; i < ownerVertices.length; ++i) {
      const v: number = ownerVertices[i]!;
      const u: number = master.coordinates[3 * v + 1]!;
      if (u < minU) {
        minU = u;
        minUIndex = v;
      }
      if (u > maxU) {
        maxU = u;
        maxUIndex = v;
      }
    }
  } else {
    const collected: number[] = [];
    for (let v: number = 0; v < vertexCount; ++v) {
      if (master.coordinates[3 * v] !== ownerIndex) continue;
      collected.push(v);
      const u: number = master.coordinates[3 * v + 1]!;
      if (u < minU) {
        minU = u;
        minUIndex = v;
      }
      if (u > maxU) {
        maxU = u;
        maxUIndex = v;
      }
    }
    ownerVertices = collected;
  }
  if (ownerVertices.length === 0)
    return { minimum: searchDomain.minimum, maximum: searchDomain.maximum };

  // Build stratified sample set including both normalized endpoints.
  const sampled: number[] = [];
  const seen: Set<number> = new Set();
  function addVertex(v: number): void {
    if (v >= 0 && !seen.has(v)) {
      seen.add(v);
      sampled.push(v);
    }
  }
  addVertex(minUIndex);
  addVertex(maxUIndex);
  if (ownerVertices.length <= MAX_RECOVERY_SAMPLES) {
    for (const v of ownerVertices) addVertex(v);
  } else {
    const stride: number = ownerVertices.length / MAX_RECOVERY_SAMPLES;
    for (let k: number = 0; k < MAX_RECOVERY_SAMPLES; ++k)
      addVertex(ownerVertices[Math.floor(k * stride)]!);
  }

  // Pre-evaluate coarse axis frames once per owner.
  const span: number = searchDomain.maximum - searchDomain.minimum;
  if (span <= DEGENERATE_SPAN_EPSILON)
    return { minimum: searchDomain.minimum, maximum: searchDomain.minimum };
  const coarseCount: number = COARSE_SAMPLES + 1;
  const coarseStations: Float64Array = new Float64Array(coarseCount);
  const coarseOrigins: Float64Array = new Float64Array(3 * coarseCount);
  const coarseTangents: Float64Array = new Float64Array(3 * coarseCount);
  for (let k: number = 0; k < coarseCount; ++k) {
    const s: number = searchDomain.minimum + (span * k) / COARSE_SAMPLES;
    const frame: IAutoMovieLoftSectionFrame = reference.at(s);
    coarseStations[k] = s;
    const o: number = 3 * k;
    coarseOrigins[o] = frame.origin[0];
    coarseOrigins[o + 1] = frame.origin[1];
    coarseOrigins[o + 2] = frame.origin[2];
    const [ux, uy, uz]: [number, number, number] = frame.u;
    const [vx, vy, vz]: [number, number, number] = frame.v;
    coarseTangents[o] = uy * vz - uz * vy;
    coarseTangents[o + 1] = uz * vx - ux * vz;
    coarseTangents[o + 2] = ux * vy - uy * vx;
  }

  const uValues: Float64Array = new Float64Array(sampled.length);
  const sValues: Float64Array = new Float64Array(sampled.length);
  for (let i: number = 0; i < sampled.length; ++i) {
    const v: number = sampled[i]!;
    uValues[i] = master.coordinates[3 * v + 1]!;
    sValues[i] = projectPointOntoAxis(
      master.positions[3 * v]! * 1000,
      master.positions[3 * v + 1]! * 1000,
      master.positions[3 * v + 2]! * 1000,
      reference,
      coarseStations,
      coarseOrigins,
      coarseTangents,
    );
  }

  // Degenerate single-station owner (all normalized stations collapse to 0).
  if (maxU - minU <= DEGENERATE_SPAN_EPSILON) {
    const med: number = medianOf(sValues);
    return { minimum: med, maximum: med };
  }

  // Fit s = a + b * u with two trimmed-inlier passes so boundary f_w outliers
  // cannot bias the recovered endpoints.
  let mask: Uint8Array = new Uint8Array(sampled.length).fill(1);
  let fit: { intercept: number; slope: number } = fitAffine(
    uValues,
    sValues,
    mask,
  );
  for (let pass: number = 0; pass < 2; ++pass) {
    const residuals: Float64Array = new Float64Array(sampled.length);
    for (let i: number = 0; i < sampled.length; ++i)
      residuals[i] = Math.abs(
        sValues[i]! - (fit.intercept + fit.slope * uValues[i]!),
      );
    const medRes: number = medianOf(residuals);
    const cutoff: number = Math.max(1e-3, 3 * medRes);
    const nextMask: Uint8Array = new Uint8Array(sampled.length);
    let kept: number = 0;
    let keptMinU: number = Infinity;
    let keptMaxU: number = -Infinity;
    for (let i: number = 0; i < sampled.length; ++i) {
      if (residuals[i]! <= cutoff) {
        nextMask[i] = 1;
        kept += 1;
        const u: number = uValues[i]!;
        if (u < keptMinU) keptMinU = u;
        if (u > keptMaxU) keptMaxU = u;
      }
    }
    if (kept < 2 || keptMaxU - keptMinU <= DEGENERATE_SPAN_EPSILON) break;
    mask = nextMask;
    fit = fitAffine(uValues, sValues, mask);
  }

  const minimum: number = fit.intercept;
  const maximum: number = fit.intercept + Math.max(0, fit.slope);
  return { minimum, maximum };
}

/** Number of coarse bracketing samples across the analytic search span. */
const COARSE_SAMPLES: number = 64;

/** Maximum number of stratified vertices projected per owner for domain fit. */
const MAX_RECOVERY_SAMPLES: number = 64;

/** Tolerance on bracketed station refinement in millimetres. */
const STATION_TOLERANCE_MM: number = 1e-11;

/** Maximum iterations for bracketed secant-bisection refinement. */
const MAX_REFINE_STEPS: number = 44;

/** Minimum normalized-station span separating non-degenerate owners from flat rings. */
const DEGENERATE_SPAN_EPSILON: number = 1e-9;

function sectionResidual(
  px: number,
  py: number,
  pz: number,
  reference: IAutoMovieViewAxis.IAxis,
  station: number,
): number {
  const frame: IAutoMovieLoftSectionFrame = reference.at(station);
  const [ux, uy, uz]: [number, number, number] = frame.u;
  const [vx, vy, vz]: [number, number, number] = frame.v;
  const wx: number = uy * vz - uz * vy;
  const wy: number = uz * vx - ux * vz;
  const wz: number = ux * vy - uy * vx;
  return (
    (px - frame.origin[0]) * wx +
    (py - frame.origin[1]) * wy +
    (pz - frame.origin[2]) * wz
  );
}

function projectPointOntoAxis(
  px: number,
  py: number,
  pz: number,
  reference: IAutoMovieViewAxis.IAxis,
  coarseStations: Float64Array,
  coarseOrigins: Float64Array,
  coarseTangents: Float64Array,
): number {
  const count: number = coarseStations.length;
  let bestIndex: number = -1;
  let bestDistSq: number = Infinity;
  let closestIdx: number = 0;
  let closestDistSq: number = Infinity;

  let prevG: number =
    (px - coarseOrigins[0]!) * coarseTangents[0]! +
    (py - coarseOrigins[1]!) * coarseTangents[1]! +
    (pz - coarseOrigins[2]!) * coarseTangents[2]!;
  {
    const dx: number = px - coarseOrigins[0]!;
    const dy: number = py - coarseOrigins[1]!;
    const dz: number = pz - coarseOrigins[2]!;
    closestDistSq = dx * dx + dy * dy + dz * dz;
  }

  for (let k: number = 1; k < count; ++k) {
    const o: number = 3 * k;
    const dx: number = px - coarseOrigins[o]!;
    const dy: number = py - coarseOrigins[o + 1]!;
    const dz: number = pz - coarseOrigins[o + 2]!;
    const distSq: number = dx * dx + dy * dy + dz * dz;
    if (distSq < closestDistSq) {
      closestDistSq = distSq;
      closestIdx = k;
    }
    const g: number =
      dx * coarseTangents[o]! +
      dy * coarseTangents[o + 1]! +
      dz * coarseTangents[o + 2]!;
    if (prevG === 0 || g === 0 || (prevG < 0 &&
      g > 0) || (prevG > 0 &&
      g < 0)) {
      const po: number = 3 * (k - 1);
      const mx: number = px - 0.5 * (coarseOrigins[po]! + coarseOrigins[o]!);
      const my: number =
        py - 0.5 * (coarseOrigins[po + 1]! + coarseOrigins[o + 1]!);
      const mz: number =
        pz - 0.5 * (coarseOrigins[po + 2]! + coarseOrigins[o + 2]!);
      const midDistSq: number = mx * mx + my * my + mz * mz;
      if (midDistSq < bestDistSq) {
        bestDistSq = midDistSq;
        bestIndex = k - 1;
      }
    }
    prevG = g;
  }

  if (bestIndex < 0) return coarseStations[closestIdx]!;

  let lo: number = coarseStations[bestIndex]!;
  let hi: number = coarseStations[bestIndex + 1]!;
  let gLo: number = sectionResidual(px, py, pz, reference, lo);
  let gHi: number = sectionResidual(px, py, pz, reference, hi);
  if (gLo === 0) return lo;
  if (gHi === 0) return hi;

  const tol: number =
    STATION_TOLERANCE_MM * Math.max(1, Math.abs(lo), Math.abs(hi));
  let stagnantSide: number = 0;
  for (let iter: number = 0; iter < MAX_REFINE_STEPS; ++iter) {
    const spanBracket: number = hi - lo;
    if (spanBracket <= tol) break;
    let probe: number = 0.5 * (lo + hi);
    if (stagnantSide < 2 && gHi !== gLo) {
      const secant: number = lo - (gLo * spanBracket) / (gHi - gLo);
      const pad: number = 0.05 * spanBracket;
      if (secant >= lo + pad && secant <= hi - pad) probe = secant;
    }
    const gProbe: number = sectionResidual(px, py, pz, reference, probe);
    if (Math.abs(gProbe) <= STATION_TOLERANCE_MM) return probe;
    if ((gLo < 0 && gProbe < 0) || (gLo > 0 && gProbe > 0)) {
      lo = probe;
      gLo = gProbe;
      stagnantSide = stagnantSide >= 0 ? stagnantSide + 1 : 1;
    } else {
      hi = probe;
      gHi = gProbe;
      stagnantSide = stagnantSide <= 0 ? stagnantSide - 1 : -1;
    }
  }
  return 0.5 * (lo + hi);
}

function fitAffine(
  u: Float64Array,
  s: Float64Array,
  mask: Uint8Array,
): { intercept: number; slope: number } {
  let count: number = 0;
  let sumU: number = 0;
  let sumS: number = 0;
  for (let i: number = 0; i < u.length; ++i) {
    if (mask[i] === 0) continue;
    count += 1;
    sumU += u[i]!;
    sumS += s[i]!;
  }
  const meanU: number = sumU / count;
  const meanS: number = sumS / count;
  let covUS: number = 0;
  let varU: number = 0;
  for (let i: number = 0; i < u.length; ++i) {
    if (mask[i] === 0) continue;
    const du: number = u[i]! - meanU;
    covUS += du * (s[i]! - meanS);
    varU += du * du;
  }
  const slope: number = varU > 0 ? covUS / varU : 0;
  return { intercept: meanS - slope * meanU, slope };
}

function medianOf(values: Float64Array): number {
  const sorted: Float64Array = Float64Array.from(values).sort();
  const mid: number = sorted.length >> 1;
  return sorted.length % 2 === 1
    ? sorted[mid]!
    : 0.5 * (sorted[mid - 1]! + sorted[mid]!);
}
