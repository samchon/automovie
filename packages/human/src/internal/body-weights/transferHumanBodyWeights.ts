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
import { fitHumanBodyTemplate } from "./fitHumanBodyTemplate";
import { inpaintHumanBodyWeights } from "./inpaintHumanBodyWeights";
import { measureHumanBodyMatchReach } from "./measureHumanBodyMatchReach";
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
 * A vertex on the midline takes the mean of its row and that row's reflection.
 *
 * @returns The template registered on the skin's joints, or null when every
 *   vertex was anchored and none needed it.
 */
export function transferHumanBodyWeights(
  input: IHumanBodyWeightBinding,
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void,
): IHumanBodyTemplateRegistration | null {
  const { positions, normals, indices, coincident, paletteIndex, weights, rows } =
    input;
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

  const limit: number = measureHumanBodyMatchReach(positions);
  const asked: Uint8Array = new Uint8Array(coincident.length);
  for (const v of open) asked[v] = 1;
  const skin: number[] = [];
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = coincident[indices[t]!]!;
    const b: number = coincident[indices[t + 1]!]!;
    const c: number = coincident[indices[t + 2]!]!;
    if (
      asked[a] === 1 &&
      asked[b] === 1 &&
      asked[c] === 1 &&
      spansArea(positions, a, b, c)
    )
      skin.push(a, b, c);
  }
  const registered: IHumanBodyTemplateRegistration = registerHumanBodyTemplate(
    HUMAN_BODY_WEIGHTS_SOMA,
    input.jointPositions,
    onSubStage,
  );
  const fitStart: number = onSubStage === undefined ? 0 : performance.now();
  const fit: ReturnType<typeof fitHumanBodyTemplate> = fitHumanBodyTemplate(
    {
      positions: registered.positions,
      normals: registered.normals,
      indices: registered.template.indices,
    },
    { positions, normals, indices: skin },
    limit,
  );
  onSubStage?.({
    stage: "bodyTransfer",
    subStage: "surfaceFit",
    milliseconds: performance.now() - fitStart,
    counts: {
      donorVertices: registered.positions.length / 3,
      stages: fit?.stages ?? 0,
    },
  });
  const registration: IHumanBodyTemplateRegistration =
    fit === null
      ? registered
      : {
          ...registered,
          positions: fit.positions,
          normals: fit.normals,
          surface: fit.surface,
        };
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
  const missing: number[] = [];
  let midlineVertices: number = 0;
  for (const v of open) {
    const at: number = 3 * v;
    for (let axis: number = 0; axis < 3; ++axis) {
      point[axis] = positions[at + axis]!;
      normal[axis] = normals[at + axis]!;
    }
    const midline: boolean = point[2] === 0;
    if (midline) ++midlineVertices;
    if (!query(point, normal, row)) {
      missing.push(v);
      continue;
    }
    let count: number = 0;
    let sum: number = 0;
    const rowUsed: Int32Array = row.used;
    const rowValues: Float64Array = row.values;
    const rowCount: number = row.count;
    if (midline) {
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
      for (let i: number = 0; i < rowCount; ++i) {
        const s: number = rowUsed[i]!;
        const weight: number = rowValues[s]!;
        const slot: number = directSlot[s]!;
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
  return registration;
}

/**
 * Whether three corners span an area in binary64. Corners on one place or on
 * one line span none, and the neighbours share their edges.
 */
function spansArea(
  p: ArrayLike<number>,
  a: number,
  b: number,
  c: number,
): boolean {
  let [aa, bb, ab]: [number, number, number] = [0, 0, 0];
  for (let axis: number = 0; axis < 3; ++axis) {
    const u: number = p[3 * b + axis]! - p[3 * a + axis]!;
    const v: number = p[3 * c + axis]! - p[3 * a + axis]!;
    aa += u * u;
    bb += v * v;
    ab += u * v;
  }
  return aa * bb - ab * ab > 0;
}
