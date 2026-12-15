import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanSkinSlotTables } from "../skin-rig/IHumanSkinSlotTables";
import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import { packHumanSkinSlotWeights } from "../skin-rig/packHumanSkinSlotWeights";
import { prepareHumanSkinSlotTables } from "../skin-rig/prepareHumanSkinSlotTables";
import { swapSkinJointSide } from "../skin-rig/swapSkinJointSide";
import { HUMAN_BODY_WEIGHTS_HM08 } from "./HUMAN_BODY_WEIGHTS_HM08";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import type { IHumanBodyWeightSlotScratch } from "./IHumanBodyWeightSlotScratch";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";
import { humanBodyTransferColumns } from "./humanBodyTransferColumns";
import { inpaintHumanBodyWeights } from "./inpaintHumanBodyWeights";
import { prepareHumanBodyWeightSlotQuery } from "./prepareHumanBodyWeightSlotQuery";

/**
 * Transfer MPFB2's body weights at rest, before splitting helper families.
 *
 * The independent face binding owns facial rows. At the neck, transfer
 * only the fraction outside the destination head mask. Evaluate the right
 * half of the registered template and reflect its palette slots via a
 * precomputed mirror table, as the ramp evaluator does. Inpaint unmatched
 * points on the welded topology before copying each seam row.
 */
export function transferHumanBodyWeights(
  input: IHumanBodyWeightBinding,
  enabled: readonly boolean[] = humanBodyTransferColumns(input.palette),
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void,
): void {
  const {
    positions,
    normals,
    coincident,
    palette,
    paletteIndex,
    boneIndices,
    weights,
    denseRows,
    denseRowsCsr,
  }: IHumanBodyWeightBinding = input;
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < positions.length; i += 3) {
    const x: number = positions[i]!;
    const y: number = positions[i + 1]!;
    const z: number = positions[i + 2]!;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const sourcePalette: readonly AutoMovieSkinJoint[] =
    HUMAN_BODY_WEIGHTS_HM08.palette;
  const sourceCount: number = sourcePalette.length;
  const paletteCount: number = palette.length;
  const sourceHeadSlot: number = sourcePalette.indexOf("head");
  const headSlot: number = paletteIndex.get("head") ?? -1;
  // Precompute source->destination direct and reflected palette slots once
  // so the vertex loop executes zero string operations or Map lookups.
  const directSlot: Int32Array = new Int32Array(sourceCount);
  const reflectedSlot: Int32Array = new Int32Array(sourceCount);
  for (let i: number = 0; i < sourceCount; ++i) {
    const joint: AutoMovieSkinJoint = sourcePalette[i]!;
    directSlot[i] = paletteIndex.get(joint) ?? -1;
    reflectedSlot[i] = paletteIndex.get(swapSkinJointSide(joint)) ?? -1;
  }
  const slotTables: IHumanSkinSlotTables = prepareHumanSkinSlotTables(
    palette,
    paletteIndex,
    "hips",
  );
  const track: boolean = onSubStage !== undefined;
  const queryCounts:
    | { signedMeshCalls: number; kdSampleCalls: number }
    | undefined = track ? { signedMeshCalls: 0, kdSampleCalls: 0 } : undefined;
  const query: ReturnType<typeof prepareHumanBodyWeightSlotQuery> =
    prepareHumanBodyWeightSlotQuery(
      HUMAN_BODY_WEIGHTS_HM08,
      input.jointPositions,
      Math.hypot(maxX - minX, maxY - minY, maxZ - minZ),
      sourceHeadSlot,
      onSubStage,
      queryCounts,
    );
  const tQuery: number = track ? performance.now() : 0;
  const rowScratch: IHumanBodyWeightSlotScratch = {
    values: new Float64Array(sourceCount),
    used: new Int32Array(sourceCount),
    count: 0,
  };
  const mappedValues: Float64Array = new Float64Array(paletteCount);
  const mappedUsed: Int32Array = new Int32Array(paletteCount);
  const entrySlots: Int32Array = new Int32Array(paletteCount);
  const entryWeights: Float64Array = new Float64Array(paletteCount);
  const point: AutoMovieVector3Tuple = [0, 0, 0];
  const normal: AutoMovieVector3Tuple = [0, 0, 0];
  const missing: number[] = [];
  const largest: Float64Array = new Float64Array(5);
  let uniqueVertices: number = 0;
  let eligibleVertices: number = 0;
  let matchedVertices: number = 0;
  let midlineVertices: number = 0;
  let mirrorCacheHits: number = 0;

  // Exact binary64 mirror cache over reflected query keys `(x, y, |z|, nx, ny, |nz|)`
  // so exact bilateral twins reuse their `+Z` twin's donor row without repeating
  // `surfaceQuery.queryWithin` or `kdSample`. Any 1-ULP or asymmetric vertex
  // misses the cache and evaluates `query` directly (100% bit-identical).
  const f64View: Float64Array = new Float64Array(1);
  const i32View: Int32Array = new Int32Array(f64View.buffer);
  function hashDouble(v: number): number {
    f64View[0] = v === 0 ? 0 : v;
    return (
      Math.imul(i32View[0]!, 0x9e3779b1) ^ Math.imul(i32View[1]!, 0x85ebca6b)
    );
  }
  function hashQuery(
    qx: number,
    qy: number,
    qz: number,
    nx: number,
    ny: number,
    nz: number,
  ): number {
    let h: number = hashDouble(qx);
    h = Math.imul(h ^ hashDouble(qy), 0x85ebca6b);
    h = Math.imul(h ^ hashDouble(qz), 0xc2b2ae35);
    h = Math.imul(h ^ hashDouble(nx), 0x27d4eb2f);
    h = Math.imul(h ^ hashDouble(ny), 0x165667b1);
    return h ^ hashDouble(nz);
  }
  let cacheHashCap: number = 1024;
  const estEntries: number = Math.max(64, coincident.length >> 1);
  while (cacheHashCap < estEntries * 2) cacheHashCap <<= 1;
  let cacheHashMask: number = cacheHashCap - 1;
  let cacheHashSlots: Int32Array = new Int32Array(cacheHashCap).fill(-1);
  let cacheEntryCap: number = estEntries;
  let cacheKeys: Float64Array = new Float64Array(6 * cacheEntryCap);
  let cacheRowStart: Int32Array = new Int32Array(cacheEntryCap);
  let cacheRowCount: Int32Array = new Int32Array(cacheEntryCap);
  let cacheEntryTotal: number = 0;
  let cacheDataCap: number = Math.max(256, estEntries * 6);
  let cacheDataSlots: Int32Array = new Int32Array(cacheDataCap);
  let cacheDataWeights: Float64Array = new Float64Array(cacheDataCap);
  let cacheDataLen: number = 0;

  function rehashMirrorCache(): void {
    cacheHashCap <<= 1;
    cacheHashMask = cacheHashCap - 1;
    cacheHashSlots = new Int32Array(cacheHashCap).fill(-1);
    for (let id: number = 0; id < cacheEntryTotal; ++id) {
      const kOff: number = 6 * id;
      let slot: number =
        hashQuery(
          cacheKeys[kOff]!,
          cacheKeys[kOff + 1]!,
          cacheKeys[kOff + 2]!,
          cacheKeys[kOff + 3]!,
          cacheKeys[kOff + 4]!,
          cacheKeys[kOff + 5]!,
        ) & cacheHashMask;
      while (cacheHashSlots[slot] !== -1) slot = (slot + 1) & cacheHashMask;
      cacheHashSlots[slot] = id;
    }
  }
  function growMirrorEntries(): void {
    const nextCap: number = cacheEntryCap * 2;
    const nk: Float64Array = new Float64Array(6 * nextCap);
    nk.set(cacheKeys);
    cacheKeys = nk;
    const ns: Int32Array = new Int32Array(nextCap);
    ns.set(cacheRowStart);
    cacheRowStart = ns;
    const nc: Int32Array = new Int32Array(nextCap);
    nc.set(cacheRowCount);
    cacheRowCount = nc;
    cacheEntryCap = nextCap;
  }
  function ensureMirrorData(need: number): void {
    if (need <= cacheDataCap) return;
    let nextCap: number = cacheDataCap * 2;
    while (nextCap < need) nextCap *= 2;
    const ns: Int32Array = new Int32Array(nextCap);
    ns.set(cacheDataSlots);
    cacheDataSlots = ns;
    const nw: Float64Array = new Float64Array(nextCap);
    nw.set(cacheDataWeights);
    cacheDataWeights = nw;
    cacheDataCap = nextCap;
  }

  for (let v: number = 0; v < coincident.length; ++v) {
    if (coincident[v] !== v) continue;
    if (track) ++uniqueVertices;
    let eligible: boolean = true;
    let head: number = 0;
    const base4: number = 4 * v;
    for (let k: number = base4; k < base4 + 4; ++k) {
      const w: number = weights[k]!;
      const b: number = boneIndices[k]!;
      if (w <= 0 || enabled[b]) continue;
      if (b === headSlot) head += w;
      else eligible = false;
    }
    if (!eligible || head >= 1) continue;
    if (track) ++eligibleVertices;
    const pOff: number = 3 * v;
    const pz: number = positions[pOff + 2]!;
    const side: number = Math.sign(pz);
    if (track && side === 0) ++midlineVertices;
    const zDir: number = side < 0 ? -1 : 1;
    const qx: number = positions[pOff]!;
    const qy: number = positions[pOff + 1]!;
    const qz: number = zDir * pz;
    const nx: number = normals[pOff]!;
    const ny: number = normals[pOff + 1]!;
    const nz: number = zDir * normals[pOff + 2]!;
    point[0] = qx;
    point[1] = qy;
    point[2] = qz;
    normal[0] = nx;
    normal[1] = ny;
    normal[2] = nz;
    // Source head weight is excluded by `sourceHeadSlot` so collar traces
    // cannot veto a matched body row while leaving the destination head mask intact.
    let matched: boolean = false;
    if (side !== 0) {
      if (cacheEntryTotal * 2 >= cacheHashCap) rehashMirrorCache();
      let slot: number = hashQuery(qx, qy, qz, nx, ny, nz) & cacheHashMask;
      let hitId: number = -1;
      for (;;) {
        const id: number = cacheHashSlots[slot]!;
        if (id === -1) break;
        const kOff: number = 6 * id;
        if (
          cacheKeys[kOff] === qx &&
          cacheKeys[kOff + 1] === qy &&
          cacheKeys[kOff + 2] === qz &&
          cacheKeys[kOff + 3] === nx &&
          cacheKeys[kOff + 4] === ny &&
          cacheKeys[kOff + 5] === nz
        ) {
          hitId = id;
          break;
        }
        slot = (slot + 1) & cacheHashMask;
      }
      if (hitId >= 0) {
        if (track) ++mirrorCacheHits;
        const rStart: number = cacheRowStart[hitId]!;
        if (rStart < 0) {
          matched = false;
        } else {
          const rCount: number = cacheRowCount[hitId]!;
          const rv: Float64Array = rowScratch.values;
          const ru: Int32Array = rowScratch.used;
          for (let i: number = 0; i < rowScratch.count; ++i) rv[ru[i]!] = 0;
          for (let i: number = 0; i < rCount; ++i) {
            const s: number = cacheDataSlots[rStart + i]!;
            ru[i] = s;
            rv[s] = cacheDataWeights[rStart + i]!;
          }
          rowScratch.count = rCount;
          matched = true;
        }
      } else {
        matched = query(point, normal, rowScratch);
        const nid: number = cacheEntryTotal++;
        if (nid === cacheEntryCap) growMirrorEntries();
        const kOff: number = 6 * nid;
        cacheKeys[kOff] = qx;
        cacheKeys[kOff + 1] = qy;
        cacheKeys[kOff + 2] = qz;
        cacheKeys[kOff + 3] = nx;
        cacheKeys[kOff + 4] = ny;
        cacheKeys[kOff + 5] = nz;
        if (!matched) {
          cacheRowStart[nid] = -1;
          cacheRowCount[nid] = 0;
        } else {
          const rCount: number = rowScratch.count;
          ensureMirrorData(cacheDataLen + rCount);
          cacheRowStart[nid] = cacheDataLen;
          cacheRowCount[nid] = rCount;
          const rv: Float64Array = rowScratch.values;
          const ru: Int32Array = rowScratch.used;
          for (let i: number = 0; i < rCount; ++i) {
            const s: number = ru[i]!;
            cacheDataSlots[cacheDataLen] = s;
            cacheDataWeights[cacheDataLen] = rv[s]!;
            ++cacheDataLen;
          }
        }
        cacheHashSlots[slot] = nid;
      }
    } else {
      matched = query(point, normal, rowScratch);
    }
    if (!matched) {
      missing.push(v);
      continue;
    }
    if (track) ++matchedVertices;
    let mappedCount: number = 0;
    const rowValues: Float64Array = rowScratch.values;
    const rowUsed: Int32Array = rowScratch.used;
    const rowCount: number = rowScratch.count;
    if (side === 0) {
      for (let i: number = 0; i < rowCount; ++i) {
        const s: number = rowUsed[i]!;
        const half: number = rowValues[s]! / 2;
        const dSlot: number = directSlot[s]!;
        if (dSlot >= 0) {
          if (mappedValues[dSlot] === 0) mappedUsed[mappedCount++] = dSlot;
          mappedValues[dSlot] = mappedValues[dSlot]! + half;
        }
        const rSlot: number = reflectedSlot[s]!;
        if (rSlot >= 0) {
          if (mappedValues[rSlot] === 0) mappedUsed[mappedCount++] = rSlot;
          mappedValues[rSlot] = mappedValues[rSlot]! + half;
        }
      }
    } else {
      const targetTable: Int32Array = side < 0 ? reflectedSlot : directSlot;
      for (let i: number = 0; i < rowCount; ++i) {
        const s: number = rowUsed[i]!;
        const dst: number = targetTable[s]!;
        if (dst < 0) continue;
        if (mappedValues[dst] === 0) mappedUsed[mappedCount++] = dst;
        mappedValues[dst] = rowValues[s]!;
      }
    }
    if (head > 0) {
      let sum: number = 0;
      for (let i: number = 0; i < mappedCount; ++i)
        sum += mappedValues[mappedUsed[i]!]!;
      const scale: number = 1 - head;
      for (let i: number = 0; i < mappedCount; ++i) {
        const dst: number = mappedUsed[i]!;
        mappedValues[dst] = (scale * mappedValues[dst]!) / sum;
      }
      if (headSlot >= 0) {
        if (mappedValues[headSlot] === 0) mappedUsed[mappedCount++] = headSlot;
        mappedValues[headSlot] = head;
      }
    }
    if (denseRowsCsr !== undefined) {
      let sum: number = 0;
      for (let i: number = 0; i < mappedCount; ++i)
        sum += mappedValues[mappedUsed[i]!]!;
      appendHumanBodyWeightDenseRow(
        denseRowsCsr,
        v,
        mappedUsed,
        mappedCount,
        mappedValues,
        sum,
      );
      for (let i: number = 0; i < mappedCount; ++i)
        mappedValues[mappedUsed[i]!] = 0;
      continue;
    }
    if (denseRows !== undefined) {
      let sum: number = 0;
      for (let i: number = 0; i < mappedCount; ++i)
        sum += mappedValues[mappedUsed[i]!]!;
      const dense: Map<AutoMovieSkinJoint, number> = new Map();
      if (sum > 0) {
        for (let i: number = 0; i < mappedCount; ++i) {
          const dst: number = mappedUsed[i]!;
          const w: number = mappedValues[dst]!;
          if (w > 0) dense.set(palette[dst]!, w / sum);
        }
      }
      denseRows.set(v, dense);
      for (let i: number = 0; i < mappedCount; ++i)
        mappedValues[mappedUsed[i]!] = 0;
      continue;
    }
    packHumanSkinSlotWeights(
      mappedValues,
      mappedUsed,
      mappedCount,
      4,
      slotTables,
      largest,
      entrySlots,
      entryWeights,
      boneIndices,
      weights,
      base4,
    );
  }
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "bodyTransfer",
      subStage: "vertexQuery",
      milliseconds: performance.now() - tQuery,
      counts: {
        totalVertices: coincident.length,
        uniqueVertices,
        eligibleVertices,
        matchedVertices,
        missingVertices: missing.length,
        signedMeshCalls: queryCounts!.signedMeshCalls,
        kdSampleCalls: queryCounts!.kdSampleCalls,
        midlineVertices,
        mirrorCacheHits,
      },
    });
  }
  inpaintHumanBodyWeights(input, missing, onSubStage);
  // The consumer copies seam rows after it has split the helper families.
}
