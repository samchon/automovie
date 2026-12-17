import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IHumanTangentFrameDiagnostics } from "./IHumanTangentFrameDiagnostics";
import type { IHumanTangentFrameTargetDelta } from "./IHumanTangentFrameTargetDelta";
import type { IHumanTangentFrameTargetInput } from "./IHumanTangentFrameTargetInput";
import type { IHumanTangentFrameTransfer } from "./IHumanTangentFrameTransfer";

/**
 * Prepare a fixed-topology tangent-frame morph-delta transporter (#5154).
 *
 * Mathematical basis (`Derived`, combining `libigl` `fef4d6da`
 * `include/igl/local_basis.cpp` and `include/igl/grad.cpp` discrete surface
 * frames and gradients with `MetaHuman-DNA-Calibration` `8297ff1`
 * `ScaleCommand.cpp` and `RotateCommand.cpp` delta transport):
 * - For every active vertex `v` in the union support of `targets`, build a
 *   deterministic neutral orthonormal frame `(T_0, B_0, N_0)` and deduplicate
 *   its 1-ring neighbours `u_1..u_m` in ascending vertex order.
 * - Project neutral 1-ring edges onto `(T_0, B_0)` as `(x_i, y_i)`, form the
 *   2x2 Gram matrix `G_0 = sum [x_i, y_i]^T [x_i, y_i]`, invert `G_0` once
 *   when `det(G_0) > 1e-12 * trace(G_0)^2`, and store the least-squares dual
 *   weights `(alpha_i, beta_i)^T = G_0^-1 [x_i, y_i]^T`.
 * - Encode each neutral position delta once as `(c_T, c_B, c_N) =
 *   (dp_0 . T_0, dp_0 . B_0, dp_0 . N_0)`, and each displaced target normal
 *   `n_t = normalize(N_0 + dn_0)` as `(m_T, m_B, m_N)`.
 * - On each slider update `(P_1, N_1)`, project live 1-ring edges onto
 *   `(N_1)^perp` and accumulate the full 2D tangent-plane deformation gradient
 *   `D = [d_T, d_B]` via `d_T = sum alpha_i q_i`, `d_B = sum beta_i q_i`.
 * - Extract the exact closed-form 2D polar orthonormal frame `(T_1, B_1)` in
 *   `(N_1)^perp` from `T_1 = normalize(d_T + (d_B x N_1))`, `B_1 = N_1 x T_1`
 *   so pure anisotropic stretch introduces zero frame twist, evaluate the
 *   symmetric stretch eigenvalues `(lambda_1, lambda_2)` in closed form, clamp
 *   them to `[0.1, 10.0]` while preserving eigenvectors, set
 *   `s_N = sqrt(lambda_1_c * lambda_2_c)`, and emit:
 *     `dp_1 = c_T d_T + c_B d_B + (s_N c_N) N_1`
 *     `dn_1 = normalize(m_T T_1 + m_B B_1 + m_N N_1) - N_1`.
 * - Satisfies zero-edit bit identity, SE(3) rigid equivariance, uniform scale
 *   equivariance, arbitrary 2D anisotropic scaling and shear in any
 *   orientation, basis independence and bilateral symmetry while falling back
 *   to parallel transport (`rotateTangent`) on rank-deficient or collapsed
 *   1-rings.
 */
export function prepareHumanTangentFrameTransfer(
  input: IHumanTangentFrameTargetInput,
): IHumanTangentFrameTransfer {
  if (input.positions.length % 3 !== 0)
    throw new Error("tangent-frame transfer positions must pack xyz triples");
  const vertexCount: number = input.positions.length / 3;
  if (input.normals.length !== 3 * vertexCount)
    throw new Error("tangent-frame transfer normals length must match positions");
  if (input.indices.length % 3 !== 0)
    throw new Error("tangent-frame transfer indices must pack triangles");

  // Step 1: discover union support of vertices moved by any target.
  const activeMask: Uint8Array = new Uint8Array(vertexCount);
  const targets: readonly IAutoMovieMeshMorphTarget[] = input.targets;
  for (const target of targets) {
    const indices: ArrayLike<number> | null = target.indices ?? null;
    if (indices === null) {
      if (target.positions.length !== 3 * vertexCount)
        throw new Error(
          `tangent-frame dense target "${target.name}" position length mismatch`,
        );
      if (target.normals !== null && target.normals.length !== 3 * vertexCount)
        throw new Error(
          `tangent-frame dense target "${target.name}" normal length mismatch`,
        );
      for (let v: number = 0; v < vertexCount; ++v) {
        const o: number = 3 * v;
        const dx: number = target.positions[o]!;
        const dy: number = target.positions[o + 1]!;
        const dz: number = target.positions[o + 2]!;
        if (dx !== 0 || dy !== 0 || dz !== 0) activeMask[v] = 1;
        else if (target.normals !== null) {
          const dnx: number = target.normals[o]!;
          const dny: number = target.normals[o + 1]!;
          const dnz: number = target.normals[o + 2]!;
          if (dnx !== 0 || dny !== 0 || dnz !== 0) activeMask[v] = 1;
        }
      }
    } else {
      if (target.positions.length !== 3 * indices.length)
        throw new Error(
          `tangent-frame sparse target "${target.name}" position length mismatch`,
        );
      if (
        target.normals !== null &&
        target.normals.length !== 3 * indices.length
      )
        throw new Error(
          `tangent-frame sparse target "${target.name}" normal length mismatch`,
        );
      for (let k: number = 0; k < indices.length; ++k) {
        const v: number = indices[k]!;
        if (v < 0 || v >= vertexCount)
          throw new Error(
            `tangent-frame sparse target "${target.name}" index ${v} out of range`,
          );
        activeMask[v] = 1;
      }
    }
  }

  let activeCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v)
    if (activeMask[v] !== 0) activeCount += 1;

  const activeVertices: Uint32Array = new Uint32Array(activeCount);
  const vertexToActive: Int32Array = new Int32Array(vertexCount).fill(-1);
  let cursor: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    if (activeMask[v] === 0) continue;
    activeVertices[cursor] = v;
    vertexToActive[v] = cursor;
    cursor += 1;
  }

  // Step 2: gather deduplicated sorted 1-ring neighbours per active vertex in
  // flat CSR storage, independent of triangle visitation order.
  const positions0: ArrayLike<number> = input.positions;
  const normals0: ArrayLike<number> = input.normals;
  const triIndices: ArrayLike<number> = input.indices;
  const triLen: number = triIndices.length;

  const rawCounts: Int32Array = new Int32Array(activeCount);
  for (let i: number = 0; i < triLen; i += 3) {
    const a: number = triIndices[i]!;
    const b: number = triIndices[i + 1]!;
    const c: number = triIndices[i + 2]!;
    const sa: number = vertexToActive[a]!;
    if (sa >= 0) {
      if (b !== a) rawCounts[sa] = rawCounts[sa]! + 1;
      if (c !== a) rawCounts[sa] = rawCounts[sa]! + 1;
    }
    const sb: number = vertexToActive[b]!;
    if (sb >= 0) {
      if (a !== b) rawCounts[sb] = rawCounts[sb]! + 1;
      if (c !== b) rawCounts[sb] = rawCounts[sb]! + 1;
    }
    const sc: number = vertexToActive[c]!;
    if (sc >= 0) {
      if (a !== c) rawCounts[sc] = rawCounts[sc]! + 1;
      if (b !== c) rawCounts[sc] = rawCounts[sc]! + 1;
    }
  }

  const rawStarts: Int32Array = new Int32Array(activeCount + 1);
  for (let slot: number = 0; slot < activeCount; ++slot)
    rawStarts[slot + 1] = rawStarts[slot]! + rawCounts[slot]!;
  const rawNeighbors: Uint32Array = new Uint32Array(rawStarts[activeCount]!);
  const rawNext: Int32Array = rawStarts.slice(0, activeCount);

  for (let i: number = 0; i < triLen; i += 3) {
    const a: number = triIndices[i]!;
    const b: number = triIndices[i + 1]!;
    const c: number = triIndices[i + 2]!;
    const sa: number = vertexToActive[a]!;
    if (sa >= 0) {
      if (b !== a) {
        const pos: number = rawNext[sa]!;
        rawNext[sa] = pos + 1;
        rawNeighbors[pos] = b;
      }
      if (c !== a) {
        const pos: number = rawNext[sa]!;
        rawNext[sa] = pos + 1;
        rawNeighbors[pos] = c;
      }
    }
    const sb: number = vertexToActive[b]!;
    if (sb >= 0) {
      if (a !== b) {
        const pos: number = rawNext[sb]!;
        rawNext[sb] = pos + 1;
        rawNeighbors[pos] = a;
      }
      if (c !== b) {
        const pos: number = rawNext[sb]!;
        rawNext[sb] = pos + 1;
        rawNeighbors[pos] = c;
      }
    }
    const sc: number = vertexToActive[c]!;
    if (sc >= 0) {
      if (a !== c) {
        const pos: number = rawNext[sc]!;
        rawNext[sc] = pos + 1;
        rawNeighbors[pos] = a;
      }
      if (b !== c) {
        const pos: number = rawNext[sc]!;
        rawNext[sc] = pos + 1;
        rawNeighbors[pos] = b;
      }
    }
  }

  const neighborStarts: Int32Array = new Int32Array(activeCount + 1);
  let uniqueTotal: number = 0;
  for (let slot: number = 0; slot < activeCount; ++slot) {
    const start: number = rawStarts[slot]!;
    const end: number = rawStarts[slot + 1]!;
    // Inline insertion sort avoids allocating one TypedArray subarray per active vertex.
    for (let i: number = start + 1; i < end; ++i) {
      const key: number = rawNeighbors[i]!;
      let j: number = i - 1;
      while (j >= start && rawNeighbors[j]! > key) {
        rawNeighbors[j + 1] = rawNeighbors[j]!;
        j -= 1;
      }
      rawNeighbors[j + 1] = key;
    }
    let prev: number = -1;
    for (let k: number = start; k < end; ++k) {
      const u: number = rawNeighbors[k]!;
      if (u === prev) continue;
      rawNeighbors[uniqueTotal++] = u;
      prev = u;
    }
    neighborStarts[slot + 1] = uniqueTotal;
  }
  const neighbors: Uint32Array = rawNeighbors.subarray(0, uniqueTotal);

  // Compute deterministic neutral orthonormal (T_0, B_0, N_0) and 1-ring
  // least-squares dual weights (alpha_i, beta_i) per active vertex.
  const refFrames: Float64Array = new Float64Array(activeCount * 9);
  const hasGradient: Uint8Array = new Uint8Array(activeCount);
  const dualAlpha: Float64Array = new Float64Array(uniqueTotal);
  const dualBeta: Float64Array = new Float64Array(uniqueTotal);
  const minTrace: number = MIN_EDGE_LENGTH_M * MIN_EDGE_LENGTH_M;

  for (let slot: number = 0; slot < activeCount; ++slot) {
    const v: number = activeVertices[slot]!;
    const vo: number = 3 * v;
    const nLen: number = Math.hypot(
      normals0[vo]!,
      normals0[vo + 1]!,
      normals0[vo + 2]!,
    );
    const nx: number = nLen > MIN_EDGE_LENGTH_M ? normals0[vo]! / nLen : 0;
    const ny: number = nLen > MIN_EDGE_LENGTH_M ? normals0[vo + 1]! / nLen : 1;
    const nz: number = nLen > MIN_EDGE_LENGTH_M ? normals0[vo + 2]! / nLen : 0;
    const basis: readonly [number, number, number] = fallbackTangent(
      nx,
      ny,
      nz,
    );
    const tx: number = basis[0];
    const ty: number = basis[1];
    const tz: number = basis[2];
    const bx: number = ny * tz - nz * ty;
    const by: number = nz * tx - nx * tz;
    const bz: number = nx * ty - ny * tx;
    const f: number = 9 * slot;
    refFrames[f] = tx;
    refFrames[f + 1] = ty;
    refFrames[f + 2] = tz;
    refFrames[f + 3] = bx;
    refFrames[f + 4] = by;
    refFrames[f + 5] = bz;
    refFrames[f + 6] = nx;
    refFrames[f + 7] = ny;
    refFrames[f + 8] = nz;

    const eStart: number = neighborStarts[slot]!;
    const eEnd: number = neighborStarts[slot + 1]!;
    if (eEnd - eStart < 2) continue;

    let gxx: number = 0;
    let gxy: number = 0;
    let gyy: number = 0;
    for (let e: number = eStart; e < eEnd; ++e) {
      const uo: number = 3 * neighbors[e]!;
      const ex: number = positions0[uo]! - positions0[vo]!;
      const ey: number = positions0[uo + 1]! - positions0[vo + 1]!;
      const ez: number = positions0[uo + 2]! - positions0[vo + 2]!;
      const x: number = ex * tx + ey * ty + ez * tz;
      const y: number = ex * bx + ey * by + ez * bz;
      dualAlpha[e] = x;
      dualBeta[e] = y;
      gxx += x * x;
      gxy += x * y;
      gyy += y * y;
    }
    const trace: number = gxx + gyy;
    const det: number = gxx * gyy - gxy * gxy;
    if (trace > minTrace && det > MIN_GRADIENT_DET_RATIO * trace * trace) {
      const invDet: number = 1 / det;
      const inv00: number = gyy * invDet;
      const inv01: number = -gxy * invDet;
      const inv11: number = gxx * invDet;
      for (let e: number = eStart; e < eEnd; ++e) {
        const x: number = dualAlpha[e]!;
        const y: number = dualBeta[e]!;
        dualAlpha[e] = inv00 * x + inv01 * y;
        dualBeta[e] = inv01 * x + inv11 * y;
      }
      hasGradient[slot] = 1;
    } else {
      for (let e: number = eStart; e < eEnd; ++e) {
        dualAlpha[e] = 0;
        dualBeta[e] = 0;
      }
    }
  }

  // Step 3: encode every target's position deltas and target normals in the
  // neutral TBN frames, and allocate reusable output buffers once.
  const preparedTargets: IPreparedTarget[] = targets.map(
    (target: IAutoMovieMeshMorphTarget): IPreparedTarget => {
      const indices: Uint32Array | null =
        target.indices === undefined || target.indices === null
          ? null
          : new Uint32Array(target.indices);
      const entryCount: number = indices === null ? vertexCount : indices.length;
      const neutralPositions: Float32Array = Float32Array.from(target.positions);
      const neutralNormals: Float32Array | null =
        target.normals === null ? null : Float32Array.from(target.normals);
      const localPos: Float64Array = new Float64Array(3 * entryCount);
      const localNorm: Float64Array | null =
        neutralNormals === null ? null : new Float64Array(3 * entryCount);
      const activeSlots: Int32Array = new Int32Array(entryCount);

      for (let k: number = 0; k < entryCount; ++k) {
        const v: number = indices === null ? k : indices[k]!;
        const slot: number = vertexToActive[v]!;
        activeSlots[k] = slot;
        if (slot < 0) continue;
        const f: number = 9 * slot;
        const tx: number = refFrames[f]!;
        const ty: number = refFrames[f + 1]!;
        const tz: number = refFrames[f + 2]!;
        const bx: number = refFrames[f + 3]!;
        const by: number = refFrames[f + 4]!;
        const bz: number = refFrames[f + 5]!;
        const nx: number = refFrames[f + 6]!;
        const ny: number = refFrames[f + 7]!;
        const nz: number = refFrames[f + 8]!;
        const o: number = 3 * k;
        const dx: number = neutralPositions[o]!;
        const dy: number = neutralPositions[o + 1]!;
        const dz: number = neutralPositions[o + 2]!;
        localPos[o] = dx * tx + dy * ty + dz * tz;
        localPos[o + 1] = dx * bx + dy * by + dz * bz;
        localPos[o + 2] = dx * nx + dy * ny + dz * nz;

        if (localNorm !== null && neutralNormals !== null) {
          const dnx: number = neutralNormals[o]!;
          const dny: number = neutralNormals[o + 1]!;
          const dnz: number = neutralNormals[o + 2]!;
          if (dnx !== 0 || dny !== 0 || dnz !== 0) {
            const mx: number = nx + dnx;
            const my: number = ny + dny;
            const mz: number = nz + dnz;
            const mLen: number = Math.hypot(mx, my, mz);
            const invM: number = mLen > MIN_EDGE_LENGTH_M ? 1 / mLen : 0;
            const ux: number = mx * invM;
            const uy: number = my * invM;
            const uz: number = mz * invM;
            localNorm[o] = ux * tx + uy * ty + uz * tz;
            localNorm[o + 1] = ux * bx + uy * by + uz * bz;
            localNorm[o + 2] = ux * nx + uy * ny + uz * nz;
          }
        }
      }

      const outPositions: Float32Array = new Float32Array(neutralPositions);
      const outNormals: Float32Array | null =
        neutralNormals === null ? null : new Float32Array(neutralNormals);
      const output: IHumanTangentFrameTargetDelta = {
        name: target.name,
        indices,
        positions: outPositions,
        normals: outNormals,
      };
      return {
        entryCount,
        activeSlots,
        neutralPositions,
        neutralNormals,
        localPos,
        localNorm,
        outPositions,
        outNormals,
        output,
      };
    },
  );

  // Reusable per-active-vertex live position-transport basis [d_T, d_B, s_N N_1]
  // and polar orthonormal frame [T_1, B_1, N_1] scratch arrays.
  const liveTangent: Float64Array = new Float64Array(activeCount * 9);
  const liveFrames: Float64Array = new Float64Array(activeCount * 9);
  const outputs: readonly IHumanTangentFrameTargetDelta[] = preparedTargets.map(
    (entry: IPreparedTarget): IHumanTangentFrameTargetDelta => entry.output,
  );
  let totalEntries: number = 0;
  for (let i: number = 0; i < preparedTargets.length; ++i)
    totalEntries += preparedTargets[i]!.entryCount;

  // Build CSR activeSlot -> touching targets so sparse edits skip untouched targets.
  const targetCount: number = preparedTargets.length;
  const slotTargetCounts: Uint32Array = new Uint32Array(activeCount);
  const slotSeenTarget: Int32Array = new Int32Array(activeCount).fill(-1);
  for (let t: number = 0; t < targetCount; ++t) {
    const activeSlots: Int32Array = preparedTargets[t]!.activeSlots;
    for (let k: number = 0; k < activeSlots.length; ++k) {
      const slot: number = activeSlots[k]!;
      if (slot < 0 || slotSeenTarget[slot] === t) continue;
      slotSeenTarget[slot] = t;
      slotTargetCounts[slot] = slotTargetCounts[slot]! + 1;
    }
  }
  const slotTargetStarts: Uint32Array = new Uint32Array(activeCount + 1);
  for (let slot: number = 0; slot < activeCount; ++slot)
    slotTargetStarts[slot + 1] =
      slotTargetStarts[slot]! + slotTargetCounts[slot]!;
  const slotTargets: Uint32Array = new Uint32Array(
    slotTargetStarts[activeCount]!,
  );
  const slotTargetCursor: Uint32Array = new Uint32Array(
    slotTargetStarts.subarray(0, activeCount),
  );
  slotSeenTarget.fill(-1);
  for (let t: number = 0; t < targetCount; ++t) {
    const activeSlots: Int32Array = preparedTargets[t]!.activeSlots;
    for (let k: number = 0; k < activeSlots.length; ++k) {
      const slot: number = activeSlots[k]!;
      if (slot < 0 || slotSeenTarget[slot] === t) continue;
      slotSeenTarget[slot] = t;
      const pos: number = slotTargetCursor[slot]!;
      slotTargetCursor[slot] = pos + 1;
      slotTargets[pos] = t;
    }
  }

  // Per-instance incremental dirty tracking (buffers start initialized to neutral).
  let allDirty: boolean = false;
  let prevDirtySlotList: Uint32Array = new Uint32Array(activeCount);
  let currDirtySlotList: Uint32Array = new Uint32Array(activeCount);
  let prevDirtySlotCount: number = 0;
  let prevDirtySlotStamp: Uint32Array = new Uint32Array(activeCount);
  let currDirtySlotStamp: Uint32Array = new Uint32Array(activeCount);
  let prevSlotGen: number = 0;
  let currSlotGen: number = 0;
  const touchedTargetList: Uint32Array = new Uint32Array(targetCount);
  const touchedTargetStamp: Uint32Array = new Uint32Array(targetCount);
  let targetStampGen: number = 0;
  const prevDirtyTargetList: Uint32Array = new Uint32Array(targetCount);
  let prevDirtyTargetCount: number = 0;

  function computeSlotFrame(
    slot: number,
    positions: ArrayLike<number>,
    normals: ArrayLike<number>,
  ): void {
    const v: number = activeVertices[slot]!;
    const vo: number = 3 * v;
    const rawNx: number = normals[vo]!;
    const rawNy: number = normals[vo + 1]!;
    const rawNz: number = normals[vo + 2]!;
    const nLen: number = Math.sqrt(
      rawNx * rawNx + rawNy * rawNy + rawNz * rawNz,
    );
    const f: number = 9 * slot;
    const nx: number =
      nLen > MIN_EDGE_LENGTH_M ? rawNx / nLen : refFrames[f + 6]!;
    const ny: number =
      nLen > MIN_EDGE_LENGTH_M ? rawNy / nLen : refFrames[f + 7]!;
    const nz: number =
      nLen > MIN_EDGE_LENGTH_M ? rawNz / nLen : refFrames[f + 8]!;

    let tx: number;
    let ty: number;
    let tz: number;
    let bx: number;
    let by: number;
    let bz: number;
    let dtx: number;
    let dty: number;
    let dtz: number;
    let dbx: number;
    let dby: number;
    let dbz: number;
    let sN: number;

    if (hasGradient[slot] === 1) {
      const px0: number = positions[vo]!;
      const py0: number = positions[vo + 1]!;
      const pz0: number = positions[vo + 2]!;
      const eStart: number = neighborStarts[slot]!;
      const eEnd: number = neighborStarts[slot + 1]!;
      dtx = 0;
      dty = 0;
      dtz = 0;
      dbx = 0;
      dby = 0;
      dbz = 0;
      for (let e: number = eStart; e < eEnd; ++e) {
        const uo: number = 3 * neighbors[e]!;
        const ex: number = positions[uo]! - px0;
        const ey: number = positions[uo + 1]! - py0;
        const ez: number = positions[uo + 2]! - pz0;
        const dotN: number = ex * nx + ey * ny + ez * nz;
        const qx: number = ex - dotN * nx;
        const qy: number = ey - dotN * ny;
        const qz: number = ez - dotN * nz;
        const alpha: number = dualAlpha[e]!;
        const beta: number = dualBeta[e]!;
        dtx += alpha * qx;
        dty += alpha * qy;
        dtz += alpha * qz;
        dbx += beta * qx;
        dby += beta * qy;
        dbz += beta * qz;
      }

      // Signed tangent-plane area det(D) = (d_T x d_B) . N_1.
      const cx: number = dty * dbz - dtz * dby;
      const cy: number = dtz * dbx - dtx * dbz;
      const cz: number = dtx * dby - dty * dbx;
      const area: number = cx * nx + cy * ny + cz * nz;

      // Exact 2D polar rotation axis p = d_T + (d_B x N_1) in (N_1)^perp.
      const bnx: number = dby * nz - dbz * ny;
      const bny: number = dbz * nx - dbx * nz;
      const bnz: number = dbx * ny - dby * nx;
      let rx: number = dtx + bnx;
      let ry: number = dty + bny;
      let rz: number = dtz + bnz;
      const rDotN: number = rx * nx + ry * ny + rz * nz;
      rx -= rDotN * nx;
      ry -= rDotN * ny;
      rz -= rDotN * nz;
      const pLen: number = Math.sqrt(rx * rx + ry * ry + rz * rz);

      if (pLen > MIN_EDGE_LENGTH_M && area >= -1e-12) {
        const invP: number = 1 / pLen;
        tx = rx * invP;
        ty = ry * invP;
        tz = rz * invP;
        bx = ny * tz - nz * ty;
        by = nz * tx - nx * tz;
        bz = nx * ty - ny * tx;

        const s11: number = dtx * tx + dty * ty + dtz * tz;
        const s22: number = dbx * bx + dby * by + dbz * bz;
        const s12: number =
          0.5 *
          (dtx * bx + dty * by + dtz * bz + dbx * tx + dby * ty + dbz * tz);
        const halfTr: number = 0.5 * (s11 + s22);
        const halfDiff: number = 0.5 * (s11 - s22);
        const rad: number = Math.hypot(halfDiff, s12);
        const l1: number = halfTr + rad;
        const l2: number = halfTr - rad;
        const c1: number = clampScale(l1);
        const c2: number = clampScale(l2);
        sN = Math.sqrt(c1 * c2);

        if (c1 !== l1 || c2 !== l2) {
          const cHalfTr: number = 0.5 * (c1 + c2);
          const cHalfDiff: number = 0.5 * (c1 - c2);
          let cs11: number;
          let cs12: number;
          let cs22: number;
          if (rad > 1e-15) {
            const ratio: number = cHalfDiff / rad;
            cs11 = cHalfTr + ratio * halfDiff;
            cs12 = ratio * s12;
            cs22 = cHalfTr - ratio * halfDiff;
          } else {
            cs11 = c1;
            cs12 = 0;
            cs22 = c1;
          }
          dtx = cs11 * tx + cs12 * bx;
          dty = cs11 * ty + cs12 * by;
          dtz = cs11 * tz + cs12 * bz;
          dbx = cs12 * tx + cs22 * bx;
          dby = cs12 * ty + cs22 * by;
          dbz = cs12 * tz + cs22 * bz;
        }
      } else {
        const rotated: readonly [number, number, number] = rotateTangent(
          refFrames[f + 6]!,
          refFrames[f + 7]!,
          refFrames[f + 8]!,
          nx,
          ny,
          nz,
          refFrames[f]!,
          refFrames[f + 1]!,
          refFrames[f + 2]!,
        );
        tx = rotated[0];
        ty = rotated[1];
        tz = rotated[2];
        bx = ny * tz - nz * ty;
        by = nz * tx - nx * tz;
        bz = nx * ty - ny * tx;
        sN = MIN_METRIC_SCALE;
        dtx = sN * tx;
        dty = sN * ty;
        dtz = sN * tz;
        dbx = sN * bx;
        dby = sN * by;
        dbz = sN * bz;
      }
    } else {
      const rotated: readonly [number, number, number] = rotateTangent(
        refFrames[f + 6]!,
        refFrames[f + 7]!,
        refFrames[f + 8]!,
        nx,
        ny,
        nz,
        refFrames[f]!,
        refFrames[f + 1]!,
        refFrames[f + 2]!,
      );
      tx = rotated[0];
      ty = rotated[1];
      tz = rotated[2];
      bx = ny * tz - nz * ty;
      by = nz * tx - nx * tz;
      bz = nx * ty - ny * tx;
      sN = 1;
      dtx = tx;
      dty = ty;
      dtz = tz;
      dbx = bx;
      dby = by;
      dbz = bz;
    }

    liveTangent[f] = dtx;
    liveTangent[f + 1] = dty;
    liveTangent[f + 2] = dtz;
    liveTangent[f + 3] = dbx;
    liveTangent[f + 4] = dby;
    liveTangent[f + 5] = dbz;
    liveTangent[f + 6] = sN * nx;
    liveTangent[f + 7] = sN * ny;
    liveTangent[f + 8] = sN * nz;

    liveFrames[f] = tx;
    liveFrames[f + 1] = ty;
    liveFrames[f + 2] = tz;
    liveFrames[f + 3] = bx;
    liveFrames[f + 4] = by;
    liveFrames[f + 5] = bz;
    liveFrames[f + 6] = nx;
    liveFrames[f + 7] = ny;
    liveFrames[f + 8] = nz;
  }

  function reconstructTargetEntry(
    entry: IPreparedTarget,
    k: number,
    slot: number,
  ): void {
    const o: number = 3 * k;
    const outPos: Float32Array = entry.outPositions;
    const outNorm: Float32Array | null = entry.outNormals;
    if (slot < 0) {
      outPos[o] = 0;
      outPos[o + 1] = 0;
      outPos[o + 2] = 0;
      if (outNorm !== null) {
        outNorm[o] = 0;
        outNorm[o + 1] = 0;
        outNorm[o + 2] = 0;
      }
      return;
    }
    const f: number = 9 * slot;
    const localPos: Float64Array = entry.localPos;
    const ct: number = localPos[o]!;
    const cb: number = localPos[o + 1]!;
    const cn: number = localPos[o + 2]!;
    outPos[o] =
      ct * liveTangent[f]! +
      cb * liveTangent[f + 3]! +
      cn * liveTangent[f + 6]!;
    outPos[o + 1] =
      ct * liveTangent[f + 1]! +
      cb * liveTangent[f + 4]! +
      cn * liveTangent[f + 7]!;
    outPos[o + 2] =
      ct * liveTangent[f + 2]! +
      cb * liveTangent[f + 5]! +
      cn * liveTangent[f + 8]!;

    const localNorm: Float64Array | null = entry.localNorm;
    if (outNorm !== null && localNorm !== null) {
      const mt: number = localNorm[o]!;
      const mb: number = localNorm[o + 1]!;
      const mn: number = localNorm[o + 2]!;
      if (mt === 0 && mb === 0 && mn === 0) {
        outNorm[o] = 0;
        outNorm[o + 1] = 0;
        outNorm[o + 2] = 0;
      } else {
        const tx: number = liveFrames[f]!;
        const ty: number = liveFrames[f + 1]!;
        const tz: number = liveFrames[f + 2]!;
        const bx: number = liveFrames[f + 3]!;
        const by: number = liveFrames[f + 4]!;
        const bz: number = liveFrames[f + 5]!;
        const nx: number = liveFrames[f + 6]!;
        const ny: number = liveFrames[f + 7]!;
        const nz: number = liveFrames[f + 8]!;
        const rx: number = mt * tx + mb * bx + mn * nx;
        const ry: number = mt * ty + mb * by + mn * ny;
        const rz: number = mt * tz + mb * bz + mn * nz;
        const rLen: number = Math.sqrt(rx * rx + ry * ry + rz * rz);
        if (rLen > MIN_EDGE_LENGTH_M) {
          outNorm[o] = rx / rLen - nx;
          outNorm[o + 1] = ry / rLen - ny;
          outNorm[o + 2] = rz / rLen - nz;
        } else {
          outNorm[o] = 0;
          outNorm[o + 1] = 0;
          outNorm[o + 2] = 0;
        }
      }
    }
  }

  function restoreAllNeutral(): void {
    for (let t: number = 0; t < targetCount; ++t) {
      const entry: IPreparedTarget = preparedTargets[t]!;
      entry.outPositions.set(entry.neutralPositions);
      if (entry.outNormals !== null && entry.neutralNormals !== null)
        entry.outNormals.set(entry.neutralNormals);
    }
    allDirty = false;
    prevDirtySlotCount = 0;
    prevDirtyTargetCount = 0;
  }

  function transfer(
    positions: ArrayLike<number>,
    normals: ArrayLike<number>,
    identity: boolean = false,
    diagnostics?: IHumanTangentFrameDiagnostics,
  ): readonly IHumanTangentFrameTargetDelta[] {
    if (positions.length !== 3 * vertexCount)
      throw new Error(
        `tangent-frame transfer positions length (${positions.length}) does not match master (${3 * vertexCount})`,
      );
    if (normals.length !== 3 * vertexCount)
      throw new Error(
        `tangent-frame transfer normals length (${normals.length}) does not match master (${3 * vertexCount})`,
      );
    if (identity) {
      if (allDirty) {
        restoreAllNeutral();
      } else if (prevDirtyTargetCount > 0) {
        for (let i: number = 0; i < prevDirtyTargetCount; ++i) {
          const entry: IPreparedTarget =
            preparedTargets[prevDirtyTargetList[i]!]!;
          entry.outPositions.set(entry.neutralPositions);
          if (entry.outNormals !== null && entry.neutralNormals !== null)
            entry.outNormals.set(entry.neutralNormals);
        }
        prevDirtySlotCount = 0;
        prevDirtyTargetCount = 0;
      }
      return outputs;
    }

    // Recompute live tangent-plane deformation gradient [d_T, d_B] and exact
    // 2D polar orthonormal frame (T_1, B_1, N_1) once per active vertex.
    for (let slot: number = 0; slot < activeCount; ++slot)
      computeSlotFrame(slot, positions, normals);

    // Reconstruct every target entry from its pre-encoded TBN coordinates.
    for (let t: number = 0; t < targetCount; ++t) {
      const entry: IPreparedTarget = preparedTargets[t]!;
      const count: number = entry.entryCount;
      const activeSlots: Int32Array = entry.activeSlots;
      for (let k: number = 0; k < count; ++k)
        reconstructTargetEntry(entry, k, activeSlots[k]!);
    }
    allDirty = true;
    prevDirtySlotCount = 0;
    prevDirtyTargetCount = 0;
    if (diagnostics !== undefined) {
      diagnostics.activeVerticesEvaluated += activeCount;
      diagnostics.targetsReconstructed += targetCount;
      diagnostics.entriesReconstructed += totalEntries;
    }
    return outputs;
  }

  function transferActive(
    positions: ArrayLike<number>,
    normals: ArrayLike<number>,
    affectedVertices: Uint32Array,
    affectedCount: number,
    diagnostics?: IHumanTangentFrameDiagnostics,
  ): readonly IHumanTangentFrameTargetDelta[] {
    if (positions.length !== 3 * vertexCount)
      throw new Error(
        `tangent-frame transfer positions length (${positions.length}) does not match master (${3 * vertexCount})`,
      );
    if (normals.length !== 3 * vertexCount)
      throw new Error(
        `tangent-frame transfer normals length (${normals.length}) does not match master (${3 * vertexCount})`,
      );
    if (allDirty) restoreAllNeutral();

    currSlotGen += 1;
    if (currSlotGen === 0xffffffff) {
      currDirtySlotStamp.fill(0);
      currSlotGen = 1;
    }
    let currDirtySlotCount: number = 0;
    for (let i: number = 0; i < affectedCount; ++i) {
      const slot: number = vertexToActive[affectedVertices[i]!]!;
      if (slot < 0 || currDirtySlotStamp[slot] === currSlotGen) continue;
      currDirtySlotStamp[slot] = currSlotGen;
      currDirtySlotList[currDirtySlotCount] = slot;
      currDirtySlotCount += 1;
    }

    if (currDirtySlotCount > activeCount / 2 && activeCount > 0)
      return transfer(positions, normals, false, diagnostics);

    for (let i: number = 0; i < currDirtySlotCount; ++i)
      computeSlotFrame(currDirtySlotList[i]!, positions, normals);

    targetStampGen += 1;
    if (targetStampGen === 0xffffffff) {
      touchedTargetStamp.fill(0);
      targetStampGen = 1;
    }
    let touchedTargetCount: number = 0;
    let nextDirtyTargetCount: number = 0;
    for (let i: number = 0; i < currDirtySlotCount; ++i) {
      const slot: number = currDirtySlotList[i]!;
      const start: number = slotTargetStarts[slot]!;
      const end: number = slotTargetStarts[slot + 1]!;
      for (let e: number = start; e < end; ++e) {
        const t: number = slotTargets[e]!;
        if (touchedTargetStamp[t] === targetStampGen) continue;
        touchedTargetStamp[t] = targetStampGen;
        touchedTargetList[touchedTargetCount] = t;
        touchedTargetCount += 1;
        prevDirtyTargetList[nextDirtyTargetCount] = t;
        nextDirtyTargetCount += 1;
      }
    }
    for (let i: number = 0; i < prevDirtySlotCount; ++i) {
      const slot: number = prevDirtySlotList[i]!;
      if (currDirtySlotStamp[slot] === currSlotGen) continue;
      const start: number = slotTargetStarts[slot]!;
      const end: number = slotTargetStarts[slot + 1]!;
      for (let e: number = start; e < end; ++e) {
        const t: number = slotTargets[e]!;
        if (touchedTargetStamp[t] === targetStampGen) continue;
        touchedTargetStamp[t] = targetStampGen;
        touchedTargetList[touchedTargetCount] = t;
        touchedTargetCount += 1;
      }
    }

    let entriesReconstructed: number = 0;
    for (let i: number = 0; i < touchedTargetCount; ++i) {
      const entry: IPreparedTarget = preparedTargets[touchedTargetList[i]!]!;
      const count: number = entry.entryCount;
      const activeSlots: Int32Array = entry.activeSlots;
      const neutralPos: Float32Array = entry.neutralPositions;
      const neutralNorm: Float32Array | null = entry.neutralNormals;
      const outPos: Float32Array = entry.outPositions;
      const outNorm: Float32Array | null = entry.outNormals;
      for (let k: number = 0; k < count; ++k) {
        const slot: number = activeSlots[k]!;
        if (slot < 0) continue;
        if (currDirtySlotStamp[slot] === currSlotGen) {
          reconstructTargetEntry(entry, k, slot);
          entriesReconstructed += 1;
        } else if (
          prevDirtySlotCount > 0 &&
          prevDirtySlotStamp[slot] === prevSlotGen
        ) {
          const o: number = 3 * k;
          outPos[o] = neutralPos[o]!;
          outPos[o + 1] = neutralPos[o + 1]!;
          outPos[o + 2] = neutralPos[o + 2]!;
          if (outNorm !== null && neutralNorm !== null) {
            outNorm[o] = neutralNorm[o]!;
            outNorm[o + 1] = neutralNorm[o + 1]!;
            outNorm[o + 2] = neutralNorm[o + 2]!;
          }
        }
      }
    }

    const tmpList: Uint32Array = prevDirtySlotList;
    prevDirtySlotList = currDirtySlotList;
    currDirtySlotList = tmpList;
    const tmpStamp: Uint32Array = prevDirtySlotStamp;
    prevDirtySlotStamp = currDirtySlotStamp;
    currDirtySlotStamp = tmpStamp;
    prevSlotGen = currSlotGen;
    prevDirtySlotCount = currDirtySlotCount;
    prevDirtyTargetCount = nextDirtyTargetCount;

    if (diagnostics !== undefined) {
      diagnostics.activeVerticesEvaluated += currDirtySlotCount;
      diagnostics.targetsReconstructed += nextDirtyTargetCount;
      diagnostics.entriesReconstructed += entriesReconstructed;
    }
    return outputs;
  }

  return {
    targetCount,
    activeVertices,
    totalEntries,
    transfer,
    transferActive,
  };
}

/** Lower clamp on local surface metric stretch to prevent degenerate collapse. */
const MIN_METRIC_SCALE: number = 0.1;

/** Upper clamp on local surface metric stretch to bound extreme edits. */
const MAX_METRIC_SCALE: number = 10.0;

/** Minimum projected tangent edge or frame length in metres. */
const MIN_EDGE_LENGTH_M: number = 1e-9;

/** Minimum normalized determinant ratio of the 2x2 neutral 1-ring Gram matrix. */
const MIN_GRADIENT_DET_RATIO: number = 1e-12;

function clampScale(scale: number): number {
  if (scale < MIN_METRIC_SCALE) return MIN_METRIC_SCALE;
  if (scale > MAX_METRIC_SCALE) return MAX_METRIC_SCALE;
  return scale;
}

/** Deterministic orthonormal tangent when building a vertex's neutral frame. */
function fallbackTangent(
  nx: number,
  ny: number,
  nz: number,
): readonly [number, number, number] {
  const ax: number = Math.abs(nx) < 0.9 ? 1 : 0;
  const ay: number = Math.abs(nx) < 0.9 ? 0 : 1;
  const az: number = 0;
  const dot: number = ax * nx + ay * ny + az * nz;
  const tx: number = ax - dot * nx;
  const ty: number = ay - dot * ny;
  const tz: number = az - dot * nz;
  const len: number = Math.hypot(tx, ty, tz) || 1;
  return [tx / len, ty / len, tz / len];
}

/**
 * Parallel-transport a neutral tangent vector `t0` by the minimal-angle
 * rotation mapping `n0` to `n1` when a vertex has no full-rank 1-ring
 * gradient.
 */
function rotateTangent(
  n0x: number,
  n0y: number,
  n0z: number,
  n1x: number,
  n1y: number,
  n1z: number,
  t0x: number,
  t0y: number,
  t0z: number,
): readonly [number, number, number] {
  const dot: number = n0x * n1x + n0y * n1y + n0z * n1z;
  if (dot > 1 - 1e-12) return [t0x, t0y, t0z];
  if (dot < -1 + 1e-12) {
    const basis: readonly [number, number, number] = fallbackTangent(
      n1x,
      n1y,
      n1z,
    );
    return basis;
  }
  const cx: number = n0y * n1z - n0z * n1y;
  const cy: number = n0z * n1x - n0x * n1z;
  const cz: number = n0x * n1y - n0y * n1x;
  const k: number = 1 / (1 + dot);
  // Rodrigues formula for R(n0 -> n1) applied to t0:
  // t0 + c x t0 + k * (c x (c x t0))
  const cxtX: number = cy * t0z - cz * t0y;
  const cxtY: number = cz * t0x - cx * t0z;
  const cxtZ: number = cx * t0y - cy * t0x;
  const rx: number = t0x + cxtX + k * (cy * cxtZ - cz * cxtY);
  const ry: number = t0y + cxtY + k * (cz * cxtX - cx * cxtZ);
  const rz: number = t0z + cxtZ + k * (cx * cxtY - cy * cxtX);
  // Re-orthogonalize against n1 to remove floating-point drift.
  const proj: number = rx * n1x + ry * n1y + rz * n1z;
  const ox: number = rx - proj * n1x;
  const oy: number = ry - proj * n1y;
  const oz: number = rz - proj * n1z;
  const len: number = Math.hypot(ox, oy, oz) || 1;
  return [ox / len, oy / len, oz / len];
}

interface IPreparedTarget {
  readonly entryCount: number;
  readonly activeSlots: Int32Array;
  readonly neutralPositions: Float32Array;
  readonly neutralNormals: Float32Array | null;
  readonly localPos: Float64Array;
  readonly localNorm: Float64Array | null;
  readonly outPositions: Float32Array;
  readonly outNormals: Float32Array | null;
  readonly output: IHumanTangentFrameTargetDelta;
}
