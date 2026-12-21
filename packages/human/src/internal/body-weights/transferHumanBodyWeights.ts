import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import { swapSkinJointSide } from "../skin-rig/swapSkinJointSide";
import { HUMAN_BODY_WEIGHTS_SOMA } from "./HUMAN_BODY_WEIGHTS_SOMA";
import type { IHumanBodyTemplateRegistration } from "./IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import type { IHumanBodyWeightSlotScratch } from "./IHumanBodyWeightSlotScratch";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";
import { inpaintHumanBodyWeights } from "./inpaintHumanBodyWeights";
import { prepareHumanBodyWeightSlotQuery } from "./prepareHumanBodyWeightSlotQuery";
import { registerHumanBodyTemplate } from "./registerHumanBodyTemplate";
import { smoothHumanBodyWeights } from "./smoothHumanBodyWeights";

/**
 * Transfer NVIDIA SOMA-X's template body weights, twist helpers included, at
 * rest.
 *
 * The three steps are those of Abdrashitov et al. 2023
 * (rin-23/RobustSkinWeightsTransferCode a60263c,
 * `src/sphere_to_plane_transfer.py`): match each vertex against the
 * registered template within 0.05 of the skin's bounding-box diagonal,
 * inpaint the vertices without a match, and smooth around them. Seam copies
 * are one vertex and take its row when packed.
 *
 * The template is evaluated on its right half. A vertex on the left takes the
 * reflected row and one on the midline the mean of both.
 *
 * @returns The template registered on the skin's joints, or null when every
 *   vertex was anchored and none needed it.
 */
export function transferHumanBodyWeights(
  input: IHumanBodyWeightBinding,
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void,
): IHumanBodyTemplateRegistration | null {
  const { positions, normals, coincident, paletteIndex, weights, rows } = input;
  const start: number = onSubStage === undefined ? 0 : performance.now();
  const open: number[] = [];
  for (let v: number = 0; v < coincident.length; ++v) {
    if (coincident[v] !== v) continue;
    const at: number = 4 * v;
    if (
      weights[at] === 0 &&
      weights[at + 1] === 0 &&
      weights[at + 2] === 0 &&
      weights[at + 3] === 0
    )
      open.push(v);
  }
  if (open.length === 0) return null;

  const sourcePalette: readonly AutoMovieSkinJoint[] =
    HUMAN_BODY_WEIGHTS_SOMA.palette;
  const sourceCount: number = sourcePalette.length;
  function slotOf(joint: AutoMovieSkinJoint): number {
    const slot: number | undefined = paletteIndex.get(joint);
    if (slot === undefined)
      throw new Error(`The skin has no joint for the body weights of ${joint}.`);
    return slot;
  }
  const directSlot: Int32Array = Int32Array.from(sourcePalette, slotOf);
  const reflectedSlot: Int32Array = Int32Array.from(
    sourcePalette,
    (joint: AutoMovieSkinJoint): number => slotOf(swapSkinJointSide(joint)),
  );

  const registration: IHumanBodyTemplateRegistration = registerHumanBodyTemplate(
    HUMAN_BODY_WEIGHTS_SOMA,
    input.jointPositions,
    onSubStage,
  );
  const limit: number = 0.05 * measureDiagonal(positions);
  const query: ReturnType<typeof prepareHumanBodyWeightSlotQuery> =
    prepareHumanBodyWeightSlotQuery(registration, limit);
  const row: IHumanBodyWeightSlotScratch = {
    values: new Float64Array(sourceCount),
    used: new Int32Array(sourceCount),
    count: 0,
  };
  const mapped: Float64Array = new Float64Array(input.palette.length);
  const mappedUsed: Int32Array = new Int32Array(input.palette.length);
  const point: AutoMovieVector3Tuple = [0, 0, 0];
  const normal: AutoMovieVector3Tuple = [0, 0, 0];
  const nearestTriangles: Int32Array = new Int32Array(coincident.length).fill(-1);
  const nearestPoints: Float64Array = new Float64Array(3 * coincident.length);
  const nearestDistances: Float64Array = new Float64Array(coincident.length);
  const recordScratch: {
    vertex: number;
    readonly triangles: Int32Array;
    readonly points: Float64Array;
    readonly distances: Float64Array;
  } = {
    vertex: 0,
    triangles: nearestTriangles,
    points: nearestPoints,
    distances: nearestDistances,
  };
  const missing: number[] = [];
  let midlineVertices: number = 0;
  for (const v of open) {
    const at: number = 3 * v;
    const z: number = positions[at + 2]!;
    const side: number = Math.sign(z);
    if (side === 0) ++midlineVertices;
    const turn: number = side < 0 ? -1 : 1;
    point[0] = positions[at]!;
    point[1] = positions[at + 1]!;
    point[2] = turn * z;
    normal[0] = normals[at]!;
    normal[1] = normals[at + 1]!;
    normal[2] = turn * normals[at + 2]!;
    recordScratch.vertex = v;
    if (!query(point, normal, row, side >= 0 ? recordScratch : undefined)) {
      missing.push(v);
      continue;
    }
    let count: number = 0;
    let sum: number = 0;
    const rowUsed: Int32Array = row.used;
    const rowValues: Float64Array = row.values;
    const rowCount: number = row.count;
    if (side === 0) {
      for (let i: number = 0; i < rowCount; ++i) {
        const s: number = rowUsed[i]!;
        const half: number = rowValues[s]! / 2;
        const dSlot: number = directSlot[s]!;
        if (mapped[dSlot] === 0) mappedUsed[count++] = dSlot;
        mapped[dSlot] = mapped[dSlot]! + half;
        sum += half;
        const rSlot: number = reflectedSlot[s]!;
        if (mapped[rSlot] === 0) mappedUsed[count++] = rSlot;
        mapped[rSlot] = mapped[rSlot]! + half;
        sum += half;
      }
    } else {
      const slotMap: Int32Array = side < 0 ? reflectedSlot : directSlot;
      for (let i: number = 0; i < rowCount; ++i) {
        const s: number = rowUsed[i]!;
        const weight: number = rowValues[s]!;
        const slot: number = slotMap[s]!;
        if (mapped[slot] === 0) mappedUsed[count++] = slot;
        mapped[slot] = mapped[slot]! + weight;
        sum += weight;
      }
    }
    appendHumanBodyWeightDenseRow(rows, v, mappedUsed, count, mapped, sum);
    for (let i: number = 0; i < count; ++i) mapped[mappedUsed[i]!] = 0;
  }
  if (onSubStage !== undefined)
    onSubStage({
      stage: "bodyTransfer",
      subStage: "vertexQuery",
      milliseconds: performance.now() - start,
      counts: {
        totalVertices: coincident.length,
        eligibleVertices: open.length,
        matchedVertices: open.length - missing.length,
        missingVertices: missing.length,
        midlineVertices,
      },
    });
  inpaintHumanBodyWeights(input, missing, onSubStage);
  smoothHumanBodyWeights(input, missing, limit, onSubStage);
  return {
    ...registration,
    nearest: {
      triangles: nearestTriangles,
      points: nearestPoints,
      distances: nearestDistances,
    },
  };
}

/** Diagonal of the points' bounding box. */
function measureDiagonal(positions: ArrayLike<number>): number {
  let lowX: number = Infinity;
  let lowY: number = Infinity;
  let lowZ: number = Infinity;
  let highX: number = -Infinity;
  let highY: number = -Infinity;
  let highZ: number = -Infinity;
  const len: number = positions.length;
  for (let i: number = 0; i + 2 < len; i += 3) {
    const x: number = positions[i]!;
    const y: number = positions[i + 1]!;
    const z: number = positions[i + 2]!;
    if (x < lowX) lowX = x;
    if (x > highX) highX = x;
    if (y < lowY) lowY = y;
    if (y > highY) highY = y;
    if (z < lowZ) lowZ = z;
    if (z > highZ) highZ = z;
  }
  return Math.hypot(highX - lowX, highY - lowY, highZ - lowZ);
}
