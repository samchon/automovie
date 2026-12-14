import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IHumanTangentFrameTargetDelta } from "./IHumanTangentFrameTargetDelta";
import type { IHumanTangentFrameTargetInput } from "./IHumanTangentFrameTargetInput";
import type { IHumanTangentFrameTransfer } from "./IHumanTangentFrameTransfer";

/** Lower clamp on local surface metric stretch to prevent degenerate collapse. */
const MIN_METRIC_SCALE: number = 0.1;

/** Upper clamp on local surface metric stretch to bound extreme edits. */
const MAX_METRIC_SCALE: number = 10.0;

/** Minimum projected tangent edge length in metres to accept a 1-ring edge. */
const MIN_EDGE_LENGTH_M: number = 1e-9;

/**
 * Prepare a fixed-topology tangent-frame morph-delta transporter (#5154).
 *
 * Mathematical basis (`Derived`, combining `libigl` `fef4d6da`
 * `include/igl/local_basis.cpp` orthonormal surface frames with
 * `MetaHuman-DNA-Calibration` `8297ff1` `ScaleCommand.cpp`/`RotateCommand.cpp`
 * scale-and-rotation delta transport):
 * - For every vertex `v` in the union support of `targets`, select two
 *   canonical 1-ring neighbours from `indices`: `u_v` maximizing the component
 *   of `P_0(u) - P_0(v)` perpendicular to the neutral normal `N_0(v)` (defining
 *   unit tangent `T_0(v)`, bitangent `B_0(v) = N_0(v) x T_0(v)`, and reference
 *   tangent length `L_{T,0}`), and `w_v` maximizing `|(P_0(w) - P_0(v)) . B_0|`
 *   (defining reference bitangent length `L_{B,0}`).
 * - Encode each neutral position delta once as `(c_T, c_B, c_N) =
 *   (dp_0 . T_0, dp_0 . B_0, dp_0 . N_0)`, and each displaced target normal
 *   `n_t = normalize(N_0 + dn_0)` as `(m_T, m_B, m_N)`.
 * - On each slider update `(P_1, N_1)`, rebuild `(T_1, B_1, N_1)` from the
 *   same canonical edges `(v, u_v)` and `(v, w_v)`, measure local stretches
 *   `s_T = L_{T,1} / L_{T,0}`, `s_B = L_{B,1} / L_{B,0}`, and
 *   `s_N = sqrt(s_T * s_B)`, then emit:
 *     `dp_1 = (s_T c_T) T_1 + (s_B c_B) B_1 + (s_N c_N) N_1`
 *     `dn_1 = normalize(m_T T_1 + m_B B_1 + m_N N_1) - N_1`.
 * - Invariants satisfied analytically:
 *   1. Zero-edit identity: `P_1 = P_0, N_1 = N_0` reproduces `dp_0, dn_0`
 *      bit-identically (and fast-paths when `identity === true`).
 *   2. Exact SE(3) rigid equivariance: `P_1 = R P_0 + t, N_1 = R N_0` yields
 *      `dp_1 = R dp_0`, `dn_1 = R dn_0`.
 *   3. Exact uniform scale equivariance: `P_1 = s P_0, N_1 = N_0` yields
 *      `dp_1 = s dp_0`, `dn_1 = dn_0` (matching MetaHuman DNA `ScaleCommand`).
 *   4. Anisotropic head/jaw/face scaling tracks local tangent and bitangent
 *      stretch independently while scaling normal amplitude by `sqrt(s_T s_B)`,
 *      keeping eyelid closures and lip seals calibrated to the reshaped
 *      aperture without eye-globe or tooth intersections.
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

  // Step 2: select canonical 1-ring tangent & bitangent reference neighbours
  // for active vertices only, in two linear passes over triangle indices.
  const tangentNeighbor: Int32Array = new Int32Array(activeCount).fill(-1);
  const tangentRefLength: Float64Array = new Float64Array(activeCount);
  const bitangentNeighbor: Int32Array = new Int32Array(activeCount).fill(-1);
  const bitangentRefLength: Float64Array = new Float64Array(activeCount);
  const bitangentRefSign: Int8Array = new Int8Array(activeCount);
  const refFrames: Float64Array = new Float64Array(activeCount * 9);

  const positions0: ArrayLike<number> = input.positions;
  const normals0: ArrayLike<number> = input.normals;
  const triIndices: ArrayLike<number> = input.indices;
  const triLen: number = triIndices.length;

  function considerTangentEdge(v: number, u: number): void {
    const slot: number = vertexToActive[v]!;
    if (slot < 0 || u === v) return;
    const vo: number = 3 * v;
    const uo: number = 3 * u;
    const nx: number = normals0[vo]!;
    const ny: number = normals0[vo + 1]!;
    const nz: number = normals0[vo + 2]!;
    const ex: number = positions0[uo]! - positions0[vo]!;
    const ey: number = positions0[uo + 1]! - positions0[vo + 1]!;
    const ez: number = positions0[uo + 2]! - positions0[vo + 2]!;
    const dotN: number = ex * nx + ey * ny + ez * nz;
    const tx: number = ex - dotN * nx;
    const ty: number = ey - dotN * ny;
    const tz: number = ez - dotN * nz;
    const len: number = Math.hypot(tx, ty, tz);
    if (len > tangentRefLength[slot]!) {
      tangentRefLength[slot] = len;
      tangentNeighbor[slot] = u;
    }
  }

  for (let i: number = 0; i < triLen; i += 3) {
    const a: number = triIndices[i]!;
    const b: number = triIndices[i + 1]!;
    const c: number = triIndices[i + 2]!;
    considerTangentEdge(a, b);
    considerTangentEdge(a, c);
    considerTangentEdge(b, a);
    considerTangentEdge(b, c);
    considerTangentEdge(c, a);
    considerTangentEdge(c, b);
  }

  // Compute neutral orthonormal (T_0, B_0, N_0) per active vertex.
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
    let tx: number;
    let ty: number;
    let tz: number;
    const u: number = tangentNeighbor[slot]!;
    const refLen: number = tangentRefLength[slot]!;
    if (u >= 0 && refLen > MIN_EDGE_LENGTH_M) {
      const uo: number = 3 * u;
      const ex: number = positions0[uo]! - positions0[vo]!;
      const ey: number = positions0[uo + 1]! - positions0[vo + 1]!;
      const ez: number = positions0[uo + 2]! - positions0[vo + 2]!;
      const dotN: number = ex * nx + ey * ny + ez * nz;
      const rx: number = ex - dotN * nx;
      const ry: number = ey - dotN * ny;
      const rz: number = ez - dotN * nz;
      const rLen: number = Math.hypot(rx, ry, rz);
      tx = rx / rLen;
      ty = ry / rLen;
      tz = rz / rLen;
      tangentRefLength[slot] = rLen;
    } else {
      tangentNeighbor[slot] = -1;
      tangentRefLength[slot] = 0;
      const basis: readonly [number, number, number] = fallbackTangent(nx, ny, nz);
      tx = basis[0];
      ty = basis[1];
      tz = basis[2];
    }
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
  }

  function considerBitangentEdge(v: number, w: number): void {
    const slot: number = vertexToActive[v]!;
    if (slot < 0 || w === v || tangentNeighbor[slot]! < 0) return;
    const vo: number = 3 * v;
    const wo: number = 3 * w;
    const f: number = 9 * slot;
    const proj: number =
      (positions0[wo]! - positions0[vo]!) * refFrames[f + 3]! +
      (positions0[wo + 1]! - positions0[vo + 1]!) * refFrames[f + 4]! +
      (positions0[wo + 2]! - positions0[vo + 2]!) * refFrames[f + 5]!;
    const absProj: number = Math.abs(proj);
    if (absProj > bitangentRefLength[slot]!) {
      bitangentRefLength[slot] = absProj;
      bitangentNeighbor[slot] = w;
      bitangentRefSign[slot] = proj < 0 ? -1 : 1;
    }
  }

  for (let i: number = 0; i < triLen; i += 3) {
    const a: number = triIndices[i]!;
    const b: number = triIndices[i + 1]!;
    const c: number = triIndices[i + 2]!;
    considerBitangentEdge(a, b);
    considerBitangentEdge(a, c);
    considerBitangentEdge(b, a);
    considerBitangentEdge(b, c);
    considerBitangentEdge(c, a);
    considerBitangentEdge(c, b);
  }
  for (let slot: number = 0; slot < activeCount; ++slot)
    if (bitangentRefLength[slot]! <= MIN_EDGE_LENGTH_M) {
      bitangentNeighbor[slot] = -1;
      bitangentRefLength[slot] = 0;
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

      const outPositions: Float32Array = new Float32Array(3 * entryCount);
      const outNormals: Float32Array | null =
        neutralNormals === null ? null : new Float32Array(3 * entryCount);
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

  // Reusable per-active-vertex live frame & metric scratch arrays.
  const liveFrames: Float64Array = new Float64Array(activeCount * 9);
  const liveScales: Float64Array = new Float64Array(activeCount * 3);
  const outputs: readonly IHumanTangentFrameTargetDelta[] = preparedTargets.map(
    (entry: IPreparedTarget): IHumanTangentFrameTargetDelta => entry.output,
  );

  function transfer(
    positions: ArrayLike<number>,
    normals: ArrayLike<number>,
    identity: boolean = false,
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
      for (const entry of preparedTargets) {
        entry.outPositions.set(entry.neutralPositions);
        if (entry.outNormals !== null && entry.neutralNormals !== null)
          entry.outNormals.set(entry.neutralNormals);
      }
      return outputs;
    }

    // Recompute live TBN frames and anisotropic local metric scales once per active vertex.
    for (let slot: number = 0; slot < activeCount; ++slot) {
      const v: number = activeVertices[slot]!;
      const vo: number = 3 * v;
      const rawNx: number = normals[vo]!;
      const rawNy: number = normals[vo + 1]!;
      const rawNz: number = normals[vo + 2]!;
      const nLen: number = Math.sqrt(rawNx * rawNx + rawNy * rawNy + rawNz * rawNz);
      const f: number = 9 * slot;
      const nx: number = nLen > MIN_EDGE_LENGTH_M ? rawNx / nLen : refFrames[f + 6]!;
      const ny: number = nLen > MIN_EDGE_LENGTH_M ? rawNy / nLen : refFrames[f + 7]!;
      const nz: number = nLen > MIN_EDGE_LENGTH_M ? rawNz / nLen : refFrames[f + 8]!;

      let tx: number;
      let ty: number;
      let tz: number;
      let sT: number = 1;
      const u: number = tangentNeighbor[slot]!;
      if (u >= 0) {
        const uo: number = 3 * u;
        const ex: number = positions[uo]! - positions[vo]!;
        const ey: number = positions[uo + 1]! - positions[vo + 1]!;
        const ez: number = positions[uo + 2]! - positions[vo + 2]!;
        const dotN: number = ex * nx + ey * ny + ez * nz;
        const rx: number = ex - dotN * nx;
        const ry: number = ey - dotN * ny;
        const rz: number = ez - dotN * nz;
        const rLen: number = Math.sqrt(rx * rx + ry * ry + rz * rz);
        if (rLen > MIN_EDGE_LENGTH_M) {
          tx = rx / rLen;
          ty = ry / rLen;
          tz = rz / rLen;
          sT = clampScale(rLen / tangentRefLength[slot]!);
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
      }

      const bx: number = ny * tz - nz * ty;
      const by: number = nz * tx - nx * tz;
      const bz: number = nx * ty - ny * tx;

      let sB: number = sT;
      const w: number = bitangentNeighbor[slot]!;
      if (w >= 0) {
        const wo: number = 3 * w;
        const proj: number =
          ((positions[wo]! - positions[vo]!) * bx +
            (positions[wo + 1]! - positions[vo + 1]!) * by +
            (positions[wo + 2]! - positions[vo + 2]!) * bz) *
          bitangentRefSign[slot]!;
        if (proj > MIN_EDGE_LENGTH_M)
          sB = clampScale(proj / bitangentRefLength[slot]!);
      }
      const sN: number = Math.sqrt(sT * sB);

      liveFrames[f] = tx;
      liveFrames[f + 1] = ty;
      liveFrames[f + 2] = tz;
      liveFrames[f + 3] = bx;
      liveFrames[f + 4] = by;
      liveFrames[f + 5] = bz;
      liveFrames[f + 6] = nx;
      liveFrames[f + 7] = ny;
      liveFrames[f + 8] = nz;
      const sOff: number = 3 * slot;
      liveScales[sOff] = sT;
      liveScales[sOff + 1] = sB;
      liveScales[sOff + 2] = sN;
    }

    // Reconstruct every target entry from its pre-encoded TBN coordinates.
    for (const entry of preparedTargets) {
      const count: number = entry.entryCount;
      const activeSlots: Int32Array = entry.activeSlots;
      const localPos: Float64Array = entry.localPos;
      const localNorm: Float64Array | null = entry.localNorm;
      const outPos: Float32Array = entry.outPositions;
      const outNorm: Float32Array | null = entry.outNormals;
      for (let k: number = 0; k < count; ++k) {
        const slot: number = activeSlots[k]!;
        const o: number = 3 * k;
        if (slot < 0) {
          outPos[o] = 0;
          outPos[o + 1] = 0;
          outPos[o + 2] = 0;
          if (outNorm !== null) {
            outNorm[o] = 0;
            outNorm[o + 1] = 0;
            outNorm[o + 2] = 0;
          }
          continue;
        }
        const f: number = 9 * slot;
        const sOff: number = 3 * slot;
        const tx: number = liveFrames[f]!;
        const ty: number = liveFrames[f + 1]!;
        const tz: number = liveFrames[f + 2]!;
        const bx: number = liveFrames[f + 3]!;
        const by: number = liveFrames[f + 4]!;
        const bz: number = liveFrames[f + 5]!;
        const nx: number = liveFrames[f + 6]!;
        const ny: number = liveFrames[f + 7]!;
        const nz: number = liveFrames[f + 8]!;
        const ct: number = localPos[o]! * liveScales[sOff]!;
        const cb: number = localPos[o + 1]! * liveScales[sOff + 1]!;
        const cn: number = localPos[o + 2]! * liveScales[sOff + 2]!;
        outPos[o] = ct * tx + cb * bx + cn * nx;
        outPos[o + 1] = ct * ty + cb * by + cn * ny;
        outPos[o + 2] = ct * tz + cb * bz + cn * nz;

        if (outNorm !== null && localNorm !== null) {
          const mt: number = localNorm[o]!;
          const mb: number = localNorm[o + 1]!;
          const mn: number = localNorm[o + 2]!;
          if (mt === 0 && mb === 0 && mn === 0) {
            outNorm[o] = 0;
            outNorm[o + 1] = 0;
            outNorm[o + 2] = 0;
          } else {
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
    }
    return outputs;
  }

  return {
    targetCount: targets.length,
    activeVertices,
    transfer,
  };
}

function clampScale(scale: number): number {
  if (scale < MIN_METRIC_SCALE) return MIN_METRIC_SCALE;
  if (scale > MAX_METRIC_SCALE) return MAX_METRIC_SCALE;
  return scale;
}

/** Deterministic orthonormal tangent when a vertex has no valid 1-ring edge. */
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
 * rotation mapping `n0` to `n1` when a vertex has no non-degenerate 1-ring
 * tangent edge.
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
    const basis: readonly [number, number, number] = fallbackTangent(n1x, n1y, n1z);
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
