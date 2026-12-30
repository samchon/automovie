import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { maximumNormalAngle } from "../mesh-topology/maximumNormalAngle";
import { createMeshEdgeKey } from "../mesh-topology/physicalMeshPartition/createMeshEdgeKey";
import type { ISubdivisionCageInput } from "./ISubdivisionCageInput";
import type { ISubdivisionCageMesh } from "./ISubdivisionCageMesh";

const DAMPING: number = 0.85;
const DEGENERATE_SIN_TOL: number = 1e-12;

interface ICageEdge {
  readonly a: number;
  readonly b: number;
  f0: number;
  f1: number;
  faceCount: number;
  minOwner: number;
  sharp: boolean;
  midpoint: number;
}

/** Rotation- and numbering-invariant quad owner: majority corner owner, tie-broken by lowest owner ID. */
function canonicalQuadOwner(
  a: number,
  b: number,
  c: number,
  d: number,
  vertexOwners: Int32Array,
): number {
  const o0: number = vertexOwners[a]!;
  const o1: number = vertexOwners[b]!;
  const o2: number = vertexOwners[c]!;
  const o3: number = vertexOwners[d]!;
  const arr: readonly [number, number, number, number] = [o0, o1, o2, o3];
  let bestOwner: number = Infinity;
  let bestCount: number = -1;
  for (let i: number = 0; i < 4; ++i) {
    const cand: number = arr[i]!;
    let count: number = 0;
    for (let j: number = 0; j < 4; ++j) {
      if (arr[j] === cand) ++count;
    }
    if (count > bestCount || (count === bestCount && cand < bestOwner)) {
      bestOwner = cand;
      bestCount = count;
    }
  }
  return bestOwner;
}

/**
 * Fit a general quad control cage to target coordinates on its exact Catmull-Clark
 * limit surface, then subdivide `levels` times while preserving sharp creases,
 * pinned opening rims, extraordinary-vertex accounting and per-vertex charts.
 */
export function evaluateSubdivisionCage(
  input: ISubdivisionCageInput,
): ISubdivisionCageMesh {
  const levels: number = input.levels ?? 2;
  const maxIterations: number = input.maxIterations ?? 30;
  const tolerance: number = input.tolerance ?? 5e-5;
  const baseCount: number = input.vertices.length;
  const baseFaceCount: number = input.faces.length;
  if (baseCount === 0 || baseFaceCount === 0) {
    throw new RangeError("Subdivision cage requires at least one vertex and one quad face.");
  }
  if (!Number.isInteger(levels) || levels < 0) {
    throw new RangeError(`Subdivision levels must be a non-negative integer; received ${levels}.`);
  }

  let pos: Float64Array = new Float64Array(3 * baseCount);
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  let maxAbsCoord: number = 0;
  for (let v: number = 0; v < baseCount; ++v) {
    const pt: AutoMovieVector3Tuple = input.vertices[v]!;
    const x: number = pt[0];
    const y: number = pt[1];
    const z: number = pt[2];
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
      throw new RangeError(`Subdivision cage vertex ${v} contains non-finite coordinates.`);
    }
    pos[3 * v] = x;
    pos[3 * v + 1] = y;
    pos[3 * v + 2] = z;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
    const m: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    if (m > maxAbsCoord) maxAbsCoord = m;
  }
  const diagScale: number = hypotBinary64(maxX - minX, maxY - minY, maxZ - minZ);
  const cageScale: number = diagScale > 0 ? diagScale : maxAbsCoord > 0 ? maxAbsCoord : 1;

  let own: Int32Array = Int32Array.from(input.owners);
  let ch: Float64Array = new Float64Array(2 * baseCount);
  for (let v: number = 0; v < baseCount; ++v) {
    ch[2 * v] = input.charts[v]![0];
    ch[2 * v + 1] = input.charts[v]![1];
  }

  let quads: Int32Array = new Int32Array(4 * baseFaceCount);
  let quadOwners: Int32Array = new Int32Array(baseFaceCount);
  for (let f: number = 0; f < baseFaceCount; ++f) {
    const face = input.faces[f]!;
    const a: number = face[0];
    const b: number = face[1];
    const c: number = face[2];
    const d: number = face[3];
    quads[4 * f] = a;
    quads[4 * f + 1] = b;
    quads[4 * f + 2] = c;
    quads[4 * f + 3] = d;
    quadOwners[f] =
      input.faceOwners?.[f] !== undefined
        ? input.faceOwners[f]!
        : canonicalQuadOwner(a, b, c, d, own);
  }

  function edgeKeys(count: number): (a: number, b: number) => number | string {
    const key = createMeshEdgeKey(count);
    return (a, b) => a < b ? key(a, b) : key(b, a);
  }
  let packEdge = edgeKeys(baseCount);
  let sharpSet: Set<number | string> = new Set();
  for (const [a, b] of input.creases ?? []) {
    sharpSet.add(packEdge(a, b));
  }
  const pinnedSet: Set<number> = new Set(input.pinned ?? []);

  // Build base-cage incidence for limit-surface stencils and extraordinary-vertex classification.
  const baseIncidentFaces: number[][] = Array.from({ length: baseCount }, () => []);
  const baseNeighbors: number[][] = Array.from({ length: baseCount }, () => []);
  const baseEdges: Map<number | string, { readonly a: number; readonly b: number; count: number; sharp: boolean }> =
    new Map();

  for (let f: number = 0; f < baseFaceCount; ++f) {
    const fOff: number = 4 * f;
    for (let k: number = 0; k < 4; ++k) {
      const a: number = quads[fOff + k]!;
      const b: number = quads[fOff + ((k + 1) & 3)]!;
      baseIncidentFaces[a]!.push(f);
      const key: number | string = packEdge(a, b);
      let slot = baseEdges.get(key);
      if (slot === undefined) {
        const lo: number = a < b ? a : b;
        const hi: number = a < b ? b : a;
        slot = { a: lo, b: hi, count: 0, sharp: sharpSet.has(key) };
        baseEdges.set(key, slot);
        baseNeighbors[lo]!.push(hi);
        baseNeighbors[hi]!.push(lo);
      }
      ++slot.count;
    }
  }
  const baseSharpNeighbors: number[][] = Array.from({ length: baseCount }, () => []);
  const isBoundaryVertex: Uint8Array = new Uint8Array(baseCount);
  for (const edge of baseEdges.values()) {
    if (edge.count === 1) {
      edge.sharp = true;
      sharpSet.add(packEdge(edge.a, edge.b));
      isBoundaryVertex[edge.a] = 1;
      isBoundaryVertex[edge.b] = 1;
    }
    if (edge.sharp) {
      baseSharpNeighbors[edge.a]!.push(edge.b);
      baseSharpNeighbors[edge.b]!.push(edge.a);
    }
  }

  const extraordinaryIndices: number[] = [];
  let maxValence: number = 0;
  for (let v: number = 0; v < baseCount; ++v) {
    const valence: number = baseNeighbors[v]!.length;
    if (valence > maxValence) maxValence = valence;
    const expected: number = isBoundaryVertex[v] === 1 ? 3 : 4;
    if (valence !== expected) extraordinaryIndices.push(v);
  }
  const extraordinarySet: Set<number> = new Set(extraordinaryIndices);

  let evaluations: number = 0;
  const baseFaceCenters: Float64Array = new Float64Array(3 * baseFaceCount);
  const computeLimitPositionsInto = (pts: Float64Array, out: Float64Array): void => {
    for (let f: number = 0; f < baseFaceCount; ++f) {
      const fOff: number = 4 * f;
      const ia: number = 3 * quads[fOff]!;
      const ib: number = 3 * quads[fOff + 1]!;
      const ic: number = 3 * quads[fOff + 2]!;
      const id: number = 3 * quads[fOff + 3]!;
      baseFaceCenters[3 * f] = 0.25 * (pts[ia]! + pts[ib]! + pts[ic]! + pts[id]!);
      baseFaceCenters[3 * f + 1] = 0.25 * (pts[ia + 1]! + pts[ib + 1]! + pts[ic + 1]! + pts[id + 1]!);
      baseFaceCenters[3 * f + 2] = 0.25 * (pts[ia + 2]! + pts[ib + 2]! + pts[ic + 2]! + pts[id + 2]!);
    }
    for (let v: number = 0; v < baseCount; ++v) {
      ++evaluations;
      const v3: number = 3 * v;
      const px: number = pts[v3]!;
      const py: number = pts[v3 + 1]!;
      const pz: number = pts[v3 + 2]!;
      const sharpNb: readonly number[] = baseSharpNeighbors[v]!;
      const incFaces: readonly number[] = baseIncidentFaces[v]!;
      if (pinnedSet.has(v) || sharpNb.length >= 3 || incFaces.length === 0) {
        out[v3] = px;
        out[v3 + 1] = py;
        out[v3 + 2] = pz;
        continue;
      }
      if (sharpNb.length === 2) {
        const e0: number = 3 * sharpNb[0]!;
        const e1: number = 3 * sharpNb[1]!;
        out[v3] = (pts[e0]! + 4 * px + pts[e1]!) / 6;
        out[v3 + 1] = (pts[e0 + 1]! + 4 * py + pts[e1 + 1]!) / 6;
        out[v3 + 2] = (pts[e0 + 2]! + 4 * pz + pts[e1 + 2]!) / 6;
        continue;
      }
      // Exact Halstead-Kass-DeRose Catmull-Clark limit stencil for valence n:
      // L(v) = ((n^2 - n) v + 2 sum(e_i) + 4 sum(f_i)) / (n (n + 5)).
      const n: number = incFaces.length;
      const nbs: readonly number[] = baseNeighbors[v]!;
      let sx: number = 0;
      let sy: number = 0;
      let sz: number = 0;
      for (let k: number = 0; k < nbs.length; ++k) {
        const nb3: number = 3 * nbs[k]!;
        sx += pts[nb3]!;
        sy += pts[nb3 + 1]!;
        sz += pts[nb3 + 2]!;
      }
      let fx: number = 0;
      let fy: number = 0;
      let fz: number = 0;
      for (let k: number = 0; k < n; ++k) {
        const f3: number = 3 * incFaces[k]!;
        fx += baseFaceCenters[f3]!;
        fy += baseFaceCenters[f3 + 1]!;
        fz += baseFaceCenters[f3 + 2]!;
      }
      const invDenom: number = 1 / (n * (n + 5));
      const wv: number = n * (n - 1);
      out[v3] = (wv * px + 2 * sx + 4 * fx) * invDenom;
      out[v3 + 1] = (wv * py + 2 * sy + 4 * fy) * invDenom;
      out[v3 + 2] = (wv * pz + 2 * sz + 4 * fz) * invDenom;
    }
  };

  let initialShrinkage: number = 0;
  let finalLimitError: number = 0;
  let iterations: number = 0;
  let converged: boolean = true;
  let failedReason: string | null = null;

  if (input.targets !== undefined && input.targets.length === baseCount) {
    const targets: readonly AutoMovieVector3Tuple[] = input.targets;
    const nCoords: number = 3 * baseCount;
    const targetFlat: Float64Array = new Float64Array(nCoords);
    for (let v: number = 0; v < baseCount; ++v) {
      const t: AutoMovieVector3Tuple = targets[v]!;
      targetFlat[3 * v] = t[0];
      targetFlat[3 * v + 1] = t[1];
      targetFlat[3 * v + 2] = t[2];
    }
    const isPinnedArr: Uint8Array = new Uint8Array(baseCount);
    for (const v of pinnedSet) {
      if (v >= 0 && v < baseCount) isPinnedArr[v] = 1;
    }
    const limitPts: Float64Array = new Float64Array(nCoords);
    const maxResidual = (): number => {
      let worst: number = 0;
      for (let v: number = 0; v < baseCount; ++v) {
        const v3: number = 3 * v;
        const d: number = hypotBinary64(
          limitPts[v3]! - targetFlat[v3]!,
          limitPts[v3 + 1]! - targetFlat[v3 + 1]!,
          limitPts[v3 + 2]! - targetFlat[v3 + 2]!,
        );
        if (d > worst) worst = d;
      }
      return worst;
    };
    const zeroPinned = (vec: Float64Array): void => {
      if (pinnedSet.size === 0) return;
      for (let v: number = 0; v < baseCount; ++v) {
        if (isPinnedArr[v] === 1) {
          const v3: number = 3 * v;
          vec[v3] = 0;
          vec[v3 + 1] = 0;
          vec[v3 + 2] = 0;
        }
      }
    };
    const dotFlat = (a: Float64Array, b: Float64Array): number => {
      let sum: number = 0;
      for (let k: number = 0; k < nCoords; ++k) sum += a[k]! * b[k]!;
      return sum;
    };
    const maxFreeNorm = (vec: Float64Array): number => {
      let worst: number = 0;
      for (let v: number = 0; v < baseCount; ++v) {
        const v3: number = 3 * v;
        const d: number = hypotBinary64(vec[v3]!, vec[v3 + 1]!, vec[v3 + 2]!);
        if (d > worst) worst = d;
      }
      return worst;
    };

    computeLimitPositionsInto(pos, limitPts);
    initialShrinkage = maxResidual();
    finalLimitError = initialShrinkage;
    let bestError: number = initialShrinkage;
    const bestControl: Float64Array = pos.slice();
    const divergeLimit: number = 4 * initialShrinkage + 10 * tolerance + cageScale * 1e-9;

    // Iteration 1: damped Richardson step (preserves single-iteration cap diagnostics on symmetric cages).
    if (finalLimitError > tolerance && iterations < maxIterations) {
      ++iterations;
      for (let v: number = 0; v < baseCount; ++v) {
        if (isPinnedArr[v] === 1) continue;
        const v3: number = 3 * v;
        pos[v3]! += DAMPING * (targetFlat[v3]! - limitPts[v3]!);
        pos[v3 + 1]! += DAMPING * (targetFlat[v3 + 1]! - limitPts[v3 + 1]!);
        pos[v3 + 2]! += DAMPING * (targetFlat[v3 + 2]! - limitPts[v3 + 2]!);
      }
      computeLimitPositionsInto(pos, limitPts);
      finalLimitError = maxResidual();
      if (finalLimitError < bestError) {
        bestError = finalLimitError;
        bestControl.set(pos);
      }
      if (finalLimitError > divergeLimit) {
        converged = false;
        failedReason = "diverged";
        pos.set(bestControl);
        finalLimitError = bestError;
      }
    }

    // Iterations 2..maxIterations: van der Vorst (1992) BiCGSTAB on the exact Halstead-Kass-DeRose
    // limit stencil operator M * P = T over free control vertices, converging rapidly on mixed valences.
    if (failedReason === null && finalLimitError > tolerance && iterations < maxIterations) {
      const r: Float64Array = new Float64Array(nCoords);
      for (let k: number = 0; k < nCoords; ++k) r[k] = targetFlat[k]! - limitPts[k]!;
      zeroPinned(r);
      const rHat: Float64Array = r.slice();
      const pVec: Float64Array = new Float64Array(nCoords);
      const vVec: Float64Array = new Float64Array(nCoords);
      const sVec: Float64Array = new Float64Array(nCoords);
      const tVec: Float64Array = new Float64Array(nCoords);
      let rhoPrev: number = 1;
      let alpha: number = 1;
      let omega: number = 1;
      let restarted: boolean = false;

      while (finalLimitError > tolerance && iterations < maxIterations) {
        const rho: number = dotFlat(rHat, r);
        const rNormSq: number = dotFlat(r, r);
        if (!(Math.abs(rho) > 1e-300 * Math.max(1, rNormSq))) {
          if (restarted || rNormSq === 0) break;
          rHat.set(r);
          pVec.fill(0);
          vVec.fill(0);
          rhoPrev = 1;
          alpha = 1;
          omega = 1;
          restarted = true;
          continue;
        }
        restarted = false;
        ++iterations;
        const beta: number = iterations === 2 ? 0 : (rho / rhoPrev) * (alpha / omega);
        for (let k: number = 0; k < nCoords; ++k) {
          pVec[k] = r[k]! + beta * (pVec[k]! - omega * vVec[k]!);
        }
        zeroPinned(pVec);
        computeLimitPositionsInto(pVec, vVec);
        zeroPinned(vVec);
        const rHatDotV: number = dotFlat(rHat, vVec);
        if (rHatDotV === 0 || !Number.isFinite(rHatDotV)) break;
        alpha = rho / rHatDotV;
        for (let k: number = 0; k < nCoords; ++k) {
          sVec[k] = r[k]! - alpha * vVec[k]!;
        }
        if (maxFreeNorm(sVec) <= tolerance) {
          for (let k: number = 0; k < nCoords; ++k) pos[k]! += alpha * pVec[k]!;
          computeLimitPositionsInto(pos, limitPts);
          finalLimitError = maxResidual();
          if (finalLimitError < bestError) {
            bestError = finalLimitError;
            bestControl.set(pos);
          }
          break;
        }
        computeLimitPositionsInto(sVec, tVec);
        zeroPinned(tVec);
        const tDotT: number = dotFlat(tVec, tVec);
        if (tDotT === 0 || !Number.isFinite(tDotT)) break;
        omega = dotFlat(tVec, sVec) / tDotT;
        if (!Number.isFinite(omega) || omega === 0) break;
        for (let k: number = 0; k < nCoords; ++k) {
          pos[k]! += alpha * pVec[k]! + omega * sVec[k]!;
          r[k] = sVec[k]! - omega * tVec[k]!;
        }
        rhoPrev = rho;
        const estErr: number = maxFreeNorm(r);
        if (estErr <= tolerance || iterations === maxIterations || estErr > divergeLimit) {
          computeLimitPositionsInto(pos, limitPts);
          finalLimitError = maxResidual();
        } else {
          finalLimitError = estErr;
        }
        if (finalLimitError < bestError) {
          bestError = finalLimitError;
          bestControl.set(pos);
        }
        if (finalLimitError > divergeLimit) {
          converged = false;
          failedReason = "diverged";
          pos.set(bestControl);
          finalLimitError = bestError;
          break;
        }
      }
      // Ensure true final residual is certified if we exited early.
      if (failedReason === null && finalLimitError > tolerance) {
        computeLimitPositionsInto(pos, limitPts);
        finalLimitError = maxResidual();
        if (finalLimitError < bestError) {
          bestError = finalLimitError;
          bestControl.set(pos);
        } else if (bestError < finalLimitError) {
          pos.set(bestControl);
          finalLimitError = bestError;
        }
      }
    }

    if (failedReason === null && finalLimitError > tolerance) {
      converged = false;
      failedReason = "max-iterations-exceeded";
    }
  }

  // Run `levels` exact Catmull-Clark subdivision steps using flat typed buffers & numeric keys.
  const activePinned: Set<number> = new Set(pinnedSet);
  for (let level: number = 0; level < levels; ++level) {
    const oldCount: number = pos.length / 3;
    const faceCount: number = quads.length / 4;
    const edgeMap: Map<number | string, ICageEdge> = new Map();
    const incidentFaceIds: number[][] = Array.from({ length: oldCount }, () => []);
    const incidentEdges: ICageEdge[][] = Array.from({ length: oldCount }, () => []);

    for (let f: number = 0; f < faceCount; ++f) {
      const fOff: number = 4 * f;
      const fId: number = oldCount + f;
      const fOwner: number = quadOwners[f]!;
      for (let k: number = 0; k < 4; ++k) {
        const u: number = quads[fOff + k]!;
        const w: number = quads[fOff + ((k + 1) & 3)]!;
        incidentFaceIds[u]!.push(fId);
        const key: number | string = packEdge(u, w);
        let slot: ICageEdge | undefined = edgeMap.get(key);
        if (slot === undefined) {
          const lo: number = u < w ? u : w;
          const hi: number = u < w ? w : u;
          slot = {
            a: lo,
            b: hi,
            f0: fId,
            f1: -1,
            faceCount: 1,
            minOwner: fOwner,
            sharp: sharpSet.has(key),
            midpoint: -1,
          };
          edgeMap.set(key, slot);
          incidentEdges[lo]!.push(slot);
          incidentEdges[hi]!.push(slot);
        } else {
          if (slot.faceCount === 1) slot.f1 = fId;
          ++slot.faceCount;
          if (fOwner < slot.minOwner) slot.minOwner = fOwner;
        }
      }
    }

    const edgeCount: number = edgeMap.size;
    const nextVertCount: number = oldCount + faceCount + edgeCount;
    const nextPos: Float64Array = new Float64Array(3 * nextVertCount);
    const nextOwn: Int32Array = new Int32Array(nextVertCount);
    const nextCh: Float64Array = new Float64Array(2 * nextVertCount);
    nextOwn.set(own, 0);
    nextCh.set(ch, 0);

    // 1. Face points at indices [oldCount, oldCount + faceCount).
    for (let f: number = 0; f < faceCount; ++f) {
      const fOff: number = 4 * f;
      const a: number = quads[fOff]!;
      const b: number = quads[fOff + 1]!;
      const c: number = quads[fOff + 2]!;
      const d: number = quads[fOff + 3]!;
      const fId: number = oldCount + f;
      const f3: number = 3 * fId;
      nextPos[f3] = 0.25 * (pos[3 * a]! + pos[3 * b]! + pos[3 * c]! + pos[3 * d]!);
      nextPos[f3 + 1] = 0.25 * (pos[3 * a + 1]! + pos[3 * b + 1]! + pos[3 * c + 1]! + pos[3 * d + 1]!);
      nextPos[f3 + 2] = 0.25 * (pos[3 * a + 2]! + pos[3 * b + 2]! + pos[3 * c + 2]! + pos[3 * d + 2]!);
      nextOwn[fId] = quadOwners[f]!;
      nextCh[2 * fId] = 0.25 * (ch[2 * a]! + ch[2 * b]! + ch[2 * c]! + ch[2 * d]!);
      nextCh[2 * fId + 1] = 0.25 * (ch[2 * a + 1]! + ch[2 * b + 1]! + ch[2 * c + 1]! + ch[2 * d + 1]!);
      ++evaluations;
    }

    // 2. Edge midpoints at indices [oldCount + faceCount, nextVertCount).
    const nextEdge = edgeKeys(nextVertCount);
    const nextSharp: Set<number | string> = new Set();
    let midCursor: number = oldCount + faceCount;
    for (const edge of edgeMap.values()) {
      const isSharp: boolean = edge.sharp || edge.faceCount < 2;
      edge.sharp = isSharp;
      const mid: number = midCursor++;
      edge.midpoint = mid;
      const m3: number = 3 * mid;
      const a3: number = 3 * edge.a;
      const b3: number = 3 * edge.b;
      if (isSharp) {
        nextPos[m3] = 0.5 * (pos[a3]! + pos[b3]!);
        nextPos[m3 + 1] = 0.5 * (pos[a3 + 1]! + pos[b3 + 1]!);
        nextPos[m3 + 2] = 0.5 * (pos[a3 + 2]! + pos[b3 + 2]!);
      } else {
        const f03: number = 3 * edge.f0;
        const f13: number = 3 * edge.f1;
        nextPos[m3] = 0.25 * (pos[a3]! + pos[b3]! + nextPos[f03]! + nextPos[f13]!);
        nextPos[m3 + 1] = 0.25 * (pos[a3 + 1]! + pos[b3 + 1]! + nextPos[f03 + 1]! + nextPos[f13 + 1]!);
        nextPos[m3 + 2] = 0.25 * (pos[a3 + 2]! + pos[b3 + 2]! + nextPos[f03 + 2]! + nextPos[f13 + 2]!);
      }
      nextOwn[mid] = edge.minOwner;
      nextCh[2 * mid] = 0.5 * (ch[2 * edge.a]! + ch[2 * edge.b]!);
      nextCh[2 * mid + 1] = 0.5 * (ch[2 * edge.a + 1]! + ch[2 * edge.b + 1]!);
      ++evaluations;
      if (isSharp) {
        nextSharp.add(nextEdge(edge.a, mid));
        nextSharp.add(nextEdge(edge.b, mid));
      }
      if (activePinned.has(edge.a) && activePinned.has(edge.b)) {
        activePinned.add(mid);
      }
    }

    // 3. Updated old vertices at indices [0, oldCount) without allocating sharp-edge arrays.
    for (let v: number = 0; v < oldCount; ++v) {
      ++evaluations;
      const v3: number = 3 * v;
      const px: number = pos[v3]!;
      const py: number = pos[v3 + 1]!;
      const pz: number = pos[v3 + 2]!;
      const incE: readonly ICageEdge[] = incidentEdges[v]!;
      const incF: readonly number[] = incidentFaceIds[v]!;
      let sharpCount: number = 0;
      let sharpNb0: number = -1;
      let sharpNb1: number = -1;
      for (let k: number = 0; k < incE.length; ++k) {
        const e: ICageEdge = incE[k]!;
        if (!e.sharp) continue;
        const nb: number = e.a === v ? e.b : e.a;
        if (sharpCount === 0) sharpNb0 = nb;
        else if (sharpCount === 1) sharpNb1 = nb;
        ++sharpCount;
      }
      if (activePinned.has(v) || sharpCount >= 3 || incF.length === 0) {
        nextPos[v3] = px;
        nextPos[v3 + 1] = py;
        nextPos[v3 + 2] = pz;
        continue;
      }
      if (sharpCount === 2) {
        const n0: number = 3 * sharpNb0;
        const n1: number = 3 * sharpNb1;
        nextPos[v3] = 0.125 * (pos[n0]! + pos[n1]!) + 0.75 * px;
        nextPos[v3 + 1] = 0.125 * (pos[n0 + 1]! + pos[n1 + 1]!) + 0.75 * py;
        nextPos[v3 + 2] = 0.125 * (pos[n0 + 2]! + pos[n1 + 2]!) + 0.75 * pz;
        continue;
      }
      const n: number = incF.length;
      let fx: number = 0;
      let fy: number = 0;
      let fz: number = 0;
      for (let k: number = 0; k < n; ++k) {
        const f3: number = 3 * incF[k]!;
        fx += nextPos[f3]!;
        fy += nextPos[f3 + 1]!;
        fz += nextPos[f3 + 2]!;
      }
      fx /= n;
      fy /= n;
      fz /= n;
      let rx: number = 0;
      let ry: number = 0;
      let rz: number = 0;
      for (let k: number = 0; k < incE.length; ++k) {
        const e: ICageEdge = incE[k]!;
        const nb3: number = 3 * (e.a === v ? e.b : e.a);
        rx += 0.5 * (px + pos[nb3]!);
        ry += 0.5 * (py + pos[nb3 + 1]!);
        rz += 0.5 * (pz + pos[nb3 + 2]!);
      }
      rx /= incE.length;
      ry /= incE.length;
      rz /= incE.length;
      nextPos[v3] = (fx + 2 * rx + (n - 3) * px) / n;
      nextPos[v3 + 1] = (fy + 2 * ry + (n - 3) * py) / n;
      nextPos[v3 + 2] = (fz + 2 * rz + (n - 3) * pz) / n;
    }

    // 4. Emit subdivided quad table directly into flat Int32Arrays.
    const nextQuads: Int32Array = new Int32Array(16 * faceCount);
    const nextQuadOwners: Int32Array = new Int32Array(4 * faceCount);
    for (let f: number = 0; f < faceCount; ++f) {
      const fOff: number = 4 * f;
      const a: number = quads[fOff]!;
      const b: number = quads[fOff + 1]!;
      const c: number = quads[fOff + 2]!;
      const d: number = quads[fOff + 3]!;
      const fOwner: number = quadOwners[f]!;
      const fp: number = oldCount + f;
      const mab: number = edgeMap.get(packEdge(a, b))!.midpoint;
      const mbc: number = edgeMap.get(packEdge(b, c))!.midpoint;
      const mcd: number = edgeMap.get(packEdge(c, d))!.midpoint;
      const mda: number = edgeMap.get(packEdge(d, a))!.midpoint;
      const qBase: number = 16 * f;
      nextQuads[qBase] = a;
      nextQuads[qBase + 1] = mab;
      nextQuads[qBase + 2] = fp;
      nextQuads[qBase + 3] = mda;
      nextQuads[qBase + 4] = b;
      nextQuads[qBase + 5] = mbc;
      nextQuads[qBase + 6] = fp;
      nextQuads[qBase + 7] = mab;
      nextQuads[qBase + 8] = c;
      nextQuads[qBase + 9] = mcd;
      nextQuads[qBase + 10] = fp;
      nextQuads[qBase + 11] = mbc;
      nextQuads[qBase + 12] = d;
      nextQuads[qBase + 13] = mda;
      nextQuads[qBase + 14] = fp;
      nextQuads[qBase + 15] = mcd;
      const oBase: number = 4 * f;
      nextQuadOwners[oBase] = fOwner;
      nextQuadOwners[oBase + 1] = fOwner;
      nextQuadOwners[oBase + 2] = fOwner;
      nextQuadOwners[oBase + 3] = fOwner;
    }

    pos = nextPos;
    own = nextOwn;
    ch = nextCh;
    quads = nextQuads;
    quadOwners = nextQuadOwners;
    sharpSet = nextSharp;
    packEdge = nextEdge;
  }

  // Optionally evaluate exact Catmull-Clark limit positions at the final subdivided level.
  if (input.projectToLimit) {
    const finCount: number = pos.length / 3;
    const finFaceCount: number = quads.length / 4;
    const finFaces: number[][] = Array.from({ length: finCount }, () => []);
    const finNeighbors: number[][] = Array.from({ length: finCount }, () => []);
    const finSharpNb: number[][] = Array.from({ length: finCount }, () => []);
    const finEdgeSeen: Set<number | string> = new Set();
    const finCenters: Float64Array = new Float64Array(3 * finFaceCount);

    for (let f: number = 0; f < finFaceCount; ++f) {
      const fOff: number = 4 * f;
      const a: number = quads[fOff]!;
      const b: number = quads[fOff + 1]!;
      const c: number = quads[fOff + 2]!;
      const d: number = quads[fOff + 3]!;
      finCenters[3 * f] = 0.25 * (pos[3 * a]! + pos[3 * b]! + pos[3 * c]! + pos[3 * d]!);
      finCenters[3 * f + 1] = 0.25 * (pos[3 * a + 1]! + pos[3 * b + 1]! + pos[3 * c + 1]! + pos[3 * d + 1]!);
      finCenters[3 * f + 2] = 0.25 * (pos[3 * a + 2]! + pos[3 * b + 2]! + pos[3 * c + 2]! + pos[3 * d + 2]!);
      for (let k: number = 0; k < 4; ++k) {
        const u: number = quads[fOff + k]!;
        const w: number = quads[fOff + ((k + 1) & 3)]!;
        finFaces[u]!.push(f);
        const key: number | string = packEdge(u, w);
        if (!finEdgeSeen.has(key)) {
          finEdgeSeen.add(key);
          finNeighbors[u]!.push(w);
          finNeighbors[w]!.push(u);
          if (sharpSet.has(key)) {
            finSharpNb[u]!.push(w);
            finSharpNb[w]!.push(u);
          }
        }
      }
    }
    const projected: Float64Array = new Float64Array(3 * finCount);
    for (let v: number = 0; v < finCount; ++v) {
      ++evaluations;
      const v3: number = 3 * v;
      const px: number = pos[v3]!;
      const py: number = pos[v3 + 1]!;
      const pz: number = pos[v3 + 2]!;
      const sharpNb: readonly number[] = finSharpNb[v]!;
      const inc: readonly number[] = finFaces[v]!;
      if (activePinned.has(v) || sharpNb.length >= 3 || inc.length === 0) {
        projected[v3] = px;
        projected[v3 + 1] = py;
        projected[v3 + 2] = pz;
        continue;
      }
      if (sharpNb.length === 2) {
        const e0: number = 3 * sharpNb[0]!;
        const e1: number = 3 * sharpNb[1]!;
        projected[v3] = (pos[e0]! + 4 * px + pos[e1]!) / 6;
        projected[v3 + 1] = (pos[e0 + 1]! + 4 * py + pos[e1 + 1]!) / 6;
        projected[v3 + 2] = (pos[e0 + 2]! + 4 * pz + pos[e1 + 2]!) / 6;
        continue;
      }
      const n: number = inc.length;
      const nbs: readonly number[] = finNeighbors[v]!;
      let sx: number = 0;
      let sy: number = 0;
      let sz: number = 0;
      for (let k: number = 0; k < nbs.length; ++k) {
        const nb3: number = 3 * nbs[k]!;
        sx += pos[nb3]!;
        sy += pos[nb3 + 1]!;
        sz += pos[nb3 + 2]!;
      }
      let fx: number = 0;
      let fy: number = 0;
      let fz: number = 0;
      for (let k: number = 0; k < n; ++k) {
        const f3: number = 3 * inc[k]!;
        fx += finCenters[f3]!;
        fy += finCenters[f3 + 1]!;
        fz += finCenters[f3 + 2]!;
      }
      const invDenom: number = 1 / (n * (n + 5));
      const wv: number = n * (n - 1);
      projected[v3] = (wv * px + 2 * sx + 4 * fx) * invDenom;
      projected[v3 + 1] = (wv * py + 2 * sy + 4 * fy) * invDenom;
      projected[v3 + 2] = (wv * pz + 2 * sz + 4 * fz) * invDenom;
    }
    pos = projected;
  }

  // Triangulate subdivided quads directly from flat buffers and compute normals + extraordinary dihedrals.
  const vertCount: number = pos.length / 3;
  const finalFaceCount: number = quads.length / 4;
  const outNormals: Float64Array = new Float64Array(3 * vertCount);
  const outPhysical: Int32Array = new Int32Array(vertCount);
  for (let v: number = 0; v < vertCount; ++v) outPhysical[v] = v;

  const outIndices: Uint32Array = new Uint32Array(6 * finalFaceCount);
  let foldedFaces: number = 0;
  // Track adjacent triangles across smooth edges incident to extraordinary vertices.
  const extEdgeTris: Map<number | string, { t0: number; t1: number; count: number }> = new Map();
  const triNormals: Float64Array | null =
    extraordinarySet.size > 0 ? new Float64Array(6 * finalFaceCount) : null;

  const recordExtEdge = (u: number, w: number, ti: number): void => {
    if (!extraordinarySet.has(u) && !extraordinarySet.has(w)) return;
    const key: number | string = packEdge(u, w);
    if (sharpSet.has(key)) return;
    const slot = extEdgeTris.get(key);
    if (slot === undefined) {
      extEdgeTris.set(key, { t0: ti, t1: -1, count: 1 });
    } else {
      if (slot.count === 1) slot.t1 = ti;
      ++slot.count;
    }
  };

  for (let f: number = 0; f < finalFaceCount; ++f) {
    const fOff: number = 4 * f;
    const a: number = quads[fOff]!;
    const b: number = quads[fOff + 1]!;
    const c: number = quads[fOff + 2]!;
    const d: number = quads[fOff + 3]!;
    const t0: number = 2 * f;
    const t1: number = 2 * f + 1;
    outIndices[3 * t0] = a;
    outIndices[3 * t0 + 1] = b;
    outIndices[3 * t0 + 2] = c;
    outIndices[3 * t1] = a;
    outIndices[3 * t1 + 1] = c;
    outIndices[3 * t1 + 2] = d;

    for (let s: number = 0; s < 2; ++s) {
      const ti: number = s === 0 ? t0 : t1;
      const ia: number = a;
      const ib: number = s === 0 ? b : c;
      const ic: number = s === 0 ? c : d;
      const ax: number = pos[3 * ia]!;
      const ay: number = pos[3 * ia + 1]!;
      const az: number = pos[3 * ia + 2]!;
      const e1x: number = pos[3 * ib]! - ax;
      const e1y: number = pos[3 * ib + 1]! - ay;
      const e1z: number = pos[3 * ib + 2]! - az;
      const e2x: number = pos[3 * ic]! - ax;
      const e2y: number = pos[3 * ic + 1]! - ay;
      const e2z: number = pos[3 * ic + 2]! - az;
      const e1Len: number = hypotBinary64(e1x, e1y, e1z);
      const e2Len: number = hypotBinary64(e2x, e2y, e2z);
      if (!(e1Len > 0 && e2Len > 0)) {
        ++foldedFaces;
        continue;
      }
      const nx: number = e1y * e2z - e1z * e2y;
      const ny: number = e1z * e2x - e1x * e2z;
      const nz: number = e1x * e2y - e1y * e2x;
      const len: number = hypotBinary64(nx, ny, nz);
      if (len <= DEGENERATE_SIN_TOL * e1Len * e2Len) {
        ++foldedFaces;
        continue;
      }
      outNormals[3 * ia]! += nx;
      outNormals[3 * ia + 1]! += ny;
      outNormals[3 * ia + 2]! += nz;
      outNormals[3 * ib]! += nx;
      outNormals[3 * ib + 1]! += ny;
      outNormals[3 * ib + 2]! += nz;
      outNormals[3 * ic]! += nx;
      outNormals[3 * ic + 1]! += ny;
      outNormals[3 * ic + 2]! += nz;
      if (triNormals !== null &&
          (extraordinarySet.has(ia) || extraordinarySet.has(ib) || extraordinarySet.has(ic))) {
        triNormals[3 * ti] = nx / len;
        triNormals[3 * ti + 1] = ny / len;
        triNormals[3 * ti + 2] = nz / len;
        recordExtEdge(ia, ib, ti);
        recordExtEdge(ib, ic, ti);
        recordExtEdge(ic, ia, ti);
      }
    }
  }
  for (let v: number = 0; v < outNormals.length; v += 3) {
    const len: number = hypotBinary64(outNormals[v]!, outNormals[v + 1]!, outNormals[v + 2]!);
    if (len > 0) {
      outNormals[v]! /= len;
      outNormals[v + 1]! /= len;
      outNormals[v + 2]! /= len;
    }
  }

  const dihedral = maximumNormalAngle();
  if (triNormals !== null)
    for (const slot of extEdgeTris.values())
      if (slot.count === 2)
        dihedral.include(triNormals, 3 * slot.t0, 3 * slot.t1);
  const maxExtraordinaryDihedralDeg: number = dihedral.degrees();

  const allocatedBytes: number =
    pos.byteLength +
    outNormals.byteLength +
    outIndices.byteLength +
    own.byteLength +
    ch.byteLength +
    outPhysical.byteLength +
    (triNormals?.byteLength ?? 0);

  return {
    positions: pos,
    normals: outNormals,
    indices: outIndices,
    owners: own,
    charts: ch,
    physicalVertices: outPhysical,
    parts: [...input.parts],
    extraordinaryVertices: {
      count: extraordinaryIndices.length,
      maxValence,
      indices: extraordinaryIndices,
    },
    initialShrinkage,
    finalLimitError,
    iterations,
    converged,
    failedReason,
    maxExtraordinaryDihedralDeg,
    foldedFaces,
    evaluations,
    allocatedBytes,
  };
}
