import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanSkinSlotTables } from "../skin-rig/IHumanSkinSlotTables";
import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import { packHumanSkinSlotWeights } from "../skin-rig/packHumanSkinSlotWeights";
import { prepareHumanSkinSlotTables } from "../skin-rig/prepareHumanSkinSlotTables";
import { swapSkinJointSide } from "../skin-rig/swapSkinJointSide";
import { HUMAN_BODY_WEIGHTS_SOMA } from "./HUMAN_BODY_WEIGHTS_SOMA";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import type { IHumanBodyWeightSlotScratch } from "./IHumanBodyWeightSlotScratch";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";
import { humanBodyTransferColumns } from "./humanBodyTransferColumns";
import { inpaintHumanBodyWeights } from "./inpaintHumanBodyWeights";
import { prepareHumanBodyWeightSlotQuery } from "./prepareHumanBodyWeightSlotQuery";

/**
 * Transfer NVIDIA SOMA-X's template body weights, twist helpers included, at
 * rest.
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
  const sourcePalette: readonly AutoMovieSkinJoint[] =
    HUMAN_BODY_WEIGHTS_SOMA.palette;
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

  const track: boolean = onSubStage !== undefined;
  const queryCounts:
    | { signedMeshCalls: number; kdSampleCalls: number }
    | undefined = track ? { signedMeshCalls: 0, kdSampleCalls: 0 } : undefined;
  // A locked face or lining has no body contribution. Do not require
  // landmark registration, a bounding box or a donor search for it.
  let query: ReturnType<typeof prepareHumanBodyWeightSlotQuery> | undefined;
  function register(): ReturnType<typeof prepareHumanBodyWeightSlotQuery> {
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
    return prepareHumanBodyWeightSlotQuery(
      HUMAN_BODY_WEIGHTS_SOMA,
      input.jointPositions,
      Math.hypot(maxX - minX, maxY - minY, maxZ - minZ),
      sourceHeadSlot,
      onSubStage,
      queryCounts,
    );
  }
  let tQuery: number = track ? performance.now() : 0;
  const rowScratch: IHumanBodyWeightSlotScratch = {
    values: new Float64Array(sourceCount),
    used: new Int32Array(sourceCount),
    count: 0,
  };
  const mappedValues: Float64Array = new Float64Array(paletteCount);
  const mappedUsed: Int32Array = new Int32Array(paletteCount);
  let slotTables: IHumanSkinSlotTables | undefined;
  let entrySlots: Int32Array | undefined;
  let entryWeights: Float64Array | undefined;
  const point: AutoMovieVector3Tuple = [0, 0, 0];
  const normal: AutoMovieVector3Tuple = [0, 0, 0];
  const missing: number[] = [];
  let largest: Float64Array | undefined;
  let uniqueVertices: number = 0;
  let eligibleVertices: number = 0;
  let matchedVertices: number = 0;
  let midlineVertices: number = 0;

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
    point[0] = positions[pOff]!;
    point[1] = positions[pOff + 1]!;
    point[2] = zDir * pz;
    normal[0] = normals[pOff]!;
    normal[1] = normals[pOff + 1]!;
    normal[2] = zDir * normals[pOff + 2]!;
    // Source head weight is excluded by `sourceHeadSlot` so collar traces
    // cannot veto a matched body row while leaving the destination head mask intact.
    if (query === undefined) {
      const start: number = track ? performance.now() : 0;
      query = register();
      if (track) tQuery += performance.now() - start;
    }
    if (!query(point, normal, rowScratch)) {
      missing.push(v);
      continue;
    }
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
    // Abdrashitov et al. (2023), §3.2 fixes only trusted rows in the
    // Dirichlet solve. A geometric match with no corresponding body joint
    // provides no boundary data, even if the destination has a head share.
    if (mappedCount === 0) {
      missing.push(v);
      continue;
    }
    if (track) ++matchedVertices;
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
      slotTables ??= prepareHumanSkinSlotTables(palette, paletteIndex, "hips"),
      largest ??= new Float64Array(5),
      entrySlots ??= new Int32Array(paletteCount),
      entryWeights ??= new Float64Array(paletteCount),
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
      },
    });
  }
  inpaintHumanBodyWeights(input, missing, onSubStage);
  // The consumer copies seam rows as it packs them (`packHumanBodySkinWeights`).
}
