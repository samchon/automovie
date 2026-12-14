import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import type { IHumanModeAEvaluator } from "./IHumanModeAEvaluator";
import type { IHumanModeBEvaluator } from "./IHumanModeBEvaluator";
import type { IHumanModeBResult } from "./IHumanModeBResult";
import type { IHumanParametricShapeEvaluator } from "./IHumanParametricShapeEvaluator";
import type { IHumanParametricShapeFrame } from "./IHumanParametricShapeFrame";
import type { IHumanParametricShapeInput } from "./IHumanParametricShapeInput";
import type { IHumanParametricShapeRequest } from "./IHumanParametricShapeRequest";
import type { IHumanParametricSkeletonUpdate } from "./IHumanParametricSkeletonUpdate";
import type { IHumanPortBandBlend } from "./IHumanPortBandBlend";
import type { IHumanShapeScatter } from "./IHumanShapeScatter";
import type { IHumanTangentFrameTargetDelta } from "./IHumanTangentFrameTargetDelta";
import type { IHumanTangentFrameTransfer } from "./IHumanTangentFrameTransfer";
import { computeHumanAreaWeightedNormals } from "./computeHumanAreaWeightedNormals";
import { extractHumanNativeSkeleton } from "./extractHumanNativeSkeleton";
import { offsetHumanSegmentFrames } from "./offsetHumanSegmentFrames";
import { prepareHumanModeAEvaluator } from "./prepareHumanModeAEvaluator";
import { prepareHumanModeBEvaluator } from "./prepareHumanModeBEvaluator";
import { prepareHumanPortBandBlend } from "./prepareHumanPortBandBlend";
import { prepareHumanTangentFrameTransfer } from "./prepareHumanTangentFrameTransfer";
import { syncHumanParametricSkeleton } from "./syncHumanParametricSkeleton";

/**
 * Prepare a unified real-time parametric shape session over one fixed master
 * topology (#5154).
 *
 * Precomputes Mode-A section coordinates, C2 quintic Hermite port-band
 * anchors, Mode-B shape basis buffers, and per-vertex TBN morph-delta frames
 * once at preparation, then evaluates every interactive slider update into
 * reused typed arrays with zero topology regeneration, zero skin re-transfer
 * and exact bit-identical reproduction at neutral zero parameters.
 */
export function prepareHumanParametricShape(
  input: IHumanParametricShapeInput,
): IHumanParametricShapeEvaluator {
  if (input.master.positions.length % 3 !== 0)
    throw new Error("parametric master positions must pack complete xyz triples");
  const vertexCount: number = input.master.positions.length / 3;
  if (input.master.normals.length !== 3 * vertexCount)
    throw new Error("parametric master normals length must match positions");
  if (input.master.indices.length % 3 !== 0)
    throw new Error("parametric master indices must pack triangles");

  const masterPositions: Float64Array = Float64Array.from(input.master.positions);
  const masterNormals: Float64Array = Float64Array.from(input.master.normals);
  const indices: Uint32Array = Uint32Array.from(input.master.indices);

  const modeA: IHumanModeAEvaluator | null =
    input.modeAOwners !== undefined && input.modeAOwners.size > 0
      ? prepareHumanModeAEvaluator(input.master, input.modeAOwners)
      : null;
  const portBlend: IHumanPortBandBlend | null =
    modeA !== null && modeA.covered < vertexCount
      ? prepareHumanPortBandBlend(
          masterPositions,
          indices,
          input.master.coordinates,
          modeA.vertices,
        )
      : null;
  const modeB: IHumanModeBEvaluator | null =
    input.modeBBasis !== undefined
      ? prepareHumanModeBEvaluator(masterPositions, input.modeBBasis)
      : null;
  const morphTransfer: IHumanTangentFrameTransfer | null =
    input.master.targets !== undefined && input.master.targets.length > 0
      ? prepareHumanTangentFrameTransfer({
          positions: masterPositions,
          normals: masterNormals,
          indices,
          targets: input.master.targets,
        })
      : null;

  const skeletonConfig: IHumanParametricShapeInput["skeleton"] = input.skeleton;
  const neutralSkeleton: IHumanParametricSkeletonUpdate | null =
    skeletonConfig !== undefined
      ? syncHumanParametricSkeleton(
          skeletonConfig.baseFrames,
          skeletonConfig.jaw,
          skeletonConfig.baseFrames,
          skeletonConfig.skeletonId,
        )
      : null;

  // Reusable per-frame buffers (zero allocations during interactive drags).
  const outPositions: Float64Array = new Float64Array(3 * vertexCount);
  const outNormals: Float64Array = new Float64Array(3 * vertexCount);
  const modeAScratch: Float64Array | null =
    modeA !== null ? new Float64Array(3 * modeA.covered) : null;

  function evaluate(
    request: IHumanParametricShapeRequest,
  ): IHumanParametricShapeFrame {
    if (request.modeA !== undefined && modeA === null)
      throw new Error("parametric session has no Mode-A owners configured");
    if (request.modeB !== undefined && modeB === null)
      throw new Error("parametric session has no Mode-B basis configured");

    // Start from the exact neutral master positions.
    outPositions.set(masterPositions);
    let shapeChanged: boolean = false;

    if (request.modeA !== undefined && modeA !== null && modeAScratch !== null) {
      const scatter: IHumanShapeScatter = modeA.evaluate(
        request.modeA,
        modeAScratch,
      );
      const count: number = scatter.vertices.length;
      for (let i: number = 0; i < count; ++i) {
        const v: number = scatter.vertices[i]!;
        const vo: number = 3 * v;
        const so: number = 3 * i;
        const px: number = scatter.positions[so]!;
        const py: number = scatter.positions[so + 1]!;
        const pz: number = scatter.positions[so + 2]!;
        if (
          px !== masterPositions[vo] ||
          py !== masterPositions[vo + 1] ||
          pz !== masterPositions[vo + 2]
        ) {
          shapeChanged = true;
          outPositions[vo] = px;
          outPositions[vo + 1] = py;
          outPositions[vo + 2] = pz;
        }
      }
      if (shapeChanged && portBlend !== null)
        portBlend.blend(outPositions, masterPositions);
    }

    let modeBResult: IHumanModeBResult | null = null;
    if (request.modeB !== undefined && modeB !== null) {
      modeBResult = modeB.apply(outPositions, request.modeB, outPositions);
      if (!modeBResult.identity) shapeChanged = true;
    }

    // Resolve live skeleton frames when requested or when Mode B shifts joints.
    const explicitFrames:
      | ReadonlyMap<string, IAutoMovieHumanSegmentFrame>
      | undefined =
      request.skeletonFrames !== undefined
        ? request.skeletonFrames
        : request.nativeFields !== undefined
          ? extractHumanNativeSkeleton(request.nativeFields).frames
          : undefined;
    const hasJointOffsets: boolean =
      modeBResult !== null && modeBResult.jointOffsets.size > 0;
    const skeletonChanged: boolean =
      explicitFrames !== undefined || hasJointOffsets;

    let skeletonUpdate: IHumanParametricSkeletonUpdate | null = null;
    if (skeletonConfig !== undefined) {
      if (skeletonChanged) {
        const baseForOffsets: ReadonlyMap<string, IAutoMovieHumanSegmentFrame> =
          explicitFrames ?? skeletonConfig.baseFrames;
        const effectiveFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame> =
          hasJointOffsets && modeBResult !== null
            ? offsetHumanSegmentFrames(baseForOffsets, modeBResult.jointOffsets)
            : baseForOffsets;
        skeletonUpdate = syncHumanParametricSkeleton(
          effectiveFrames,
          skeletonConfig.jaw,
          skeletonConfig.baseFrames,
          skeletonConfig.skeletonId,
        );
      } else {
        skeletonUpdate = neutralSkeleton;
      }
    }

    const identity: boolean = !shapeChanged && !skeletonChanged;
    if (!shapeChanged) {
      outNormals.set(masterNormals);
    } else {
      computeHumanAreaWeightedNormals(outPositions, indices, outNormals);
    }

    const morphDeltas: readonly IHumanTangentFrameTargetDelta[] | undefined =
      morphTransfer !== null
        ? morphTransfer.transfer(outPositions, outNormals, !shapeChanged)
        : undefined;

    return {
      positions: outPositions,
      normals: outNormals,
      ...(skeletonUpdate === null
        ? {}
        : {
            restTransforms: skeletonUpdate.restTransforms,
            restFrames: skeletonUpdate.restFrames,
          }),
      ...(morphDeltas === undefined ? {} : { morphDeltas }),
      identity,
    };
  }

  return {
    vertexCount,
    modeA,
    modeB,
    morphTransfer,
    evaluate,
  };
}
