import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import type { IHumanModeADiagnostics } from "./IHumanModeADiagnostics";
import type { IHumanModeAEvaluator } from "./IHumanModeAEvaluator";
import type { IHumanModeAOwnerSpec } from "./IHumanModeAOwnerSpec";
import type { IHumanModeAUpdate } from "./IHumanModeAUpdate";
import type { IHumanModeBDiagnostics } from "./IHumanModeBDiagnostics";
import type { IHumanModeBEvaluator } from "./IHumanModeBEvaluator";
import type { IHumanModeBResult } from "./IHumanModeBResult";
import type { IHumanNativeModeAAdaptResult } from "./IHumanNativeModeAAdaptResult";
import type { IHumanNativeModeAAdapter } from "./IHumanNativeModeAAdapter";
import type { IHumanParametricShapeDiagnostics } from "./IHumanParametricShapeDiagnostics";
import type { IHumanParametricShapeEvaluator } from "./IHumanParametricShapeEvaluator";
import type { IHumanParametricShapeFrame } from "./IHumanParametricShapeFrame";
import type { IHumanParametricShapeInput } from "./IHumanParametricShapeInput";
import type { IHumanParametricShapeRequest } from "./IHumanParametricShapeRequest";
import type { IHumanParametricSkeletonUpdate } from "./IHumanParametricSkeletonUpdate";
import type { IHumanPortBandBlend } from "./IHumanPortBandBlend";
import type { IHumanPortBandDiagnostics } from "./IHumanPortBandDiagnostics";
import type { IHumanShapeScatter } from "./IHumanShapeScatter";
import type { IHumanTangentFrameDiagnostics } from "./IHumanTangentFrameDiagnostics";
import type { IHumanTangentFrameTargetDelta } from "./IHumanTangentFrameTargetDelta";
import type { IHumanTangentFrameTransfer } from "./IHumanTangentFrameTransfer";
import { computeHumanAreaWeightedNormals } from "./computeHumanAreaWeightedNormals";
import { extractHumanNativeSkeleton } from "./extractHumanNativeSkeleton";
import { offsetHumanSegmentFrames } from "./offsetHumanSegmentFrames";
import { prepareHumanModeAEvaluator } from "./prepareHumanModeAEvaluator";
import { prepareHumanModeBEvaluator } from "./prepareHumanModeBEvaluator";
import { prepareHumanNativeModeAAdapter } from "./prepareHumanNativeModeAAdapter";
import { prepareHumanPortBandBlend } from "./prepareHumanPortBandBlend";
import { prepareHumanTangentFrameTransfer } from "./prepareHumanTangentFrameTransfer";
import { syncHumanParametricSkeleton } from "./syncHumanParametricSkeleton";

/**
 * Prepare a unified real-time parametric shape session over one fixed master
 * topology (#5154).
 *
 * Precomputes Mode-A section coordinates (optionally wired directly from
 * `input.native` via `prepareHumanNativeModeAAdapter`), C2 quintic Hermite
 * port-band anchors, Mode-B shape basis buffers, and per-vertex TBN morph-delta
 * frames once at preparation, then evaluates every interactive slider update
 * into reused typed arrays with zero topology regeneration, zero skin
 * re-transfer and exact bit-identical reproduction at neutral zero parameters.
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

  const nativeAdapter: IHumanNativeModeAAdapter | null =
    input.native !== undefined
      ? prepareHumanNativeModeAAdapter({
          ...input.native,
          servedOwners: input.native.servedOwners ?? input.master.owners,
        })
      : null;

  let effectiveModeAOwners: ReadonlyMap<string, IHumanModeAOwnerSpec> | undefined =
    input.modeAOwners;
  if (nativeAdapter !== null && nativeAdapter.ownerSpecs.size > 0) {
    if (effectiveModeAOwners === undefined) {
      effectiveModeAOwners = nativeAdapter.ownerSpecs;
    } else {
      const merged: Map<string, IHumanModeAOwnerSpec> = new Map(
        nativeAdapter.ownerSpecs,
      );
      for (const [name, spec] of effectiveModeAOwners) merged.set(name, spec);
      effectiveModeAOwners = merged;
    }
  }

  const modeA: IHumanModeAEvaluator | null =
    effectiveModeAOwners !== undefined && effectiveModeAOwners.size > 0
      ? prepareHumanModeAEvaluator(input.master, effectiveModeAOwners)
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
  const triangleCount: number = indices.length / 3;

  if (input.onPrepareDiagnostics !== undefined) {
    input.onPrepareDiagnostics({
      vertexCount,
      triangleCount,
      modeAOwnerCount: modeA?.ownerCount ?? 0,
      modeACoveredVertices: modeA?.covered ?? 0,
      modeAUniqueStations: modeA?.uniqueStationCount ?? 0,
      modeARecoveredDomains: modeA?.recoveredDomainCount ?? 0,
      portBandBridgedVertices: portBlend?.bridgedCount ?? 0,
      modeBComponentCount: modeB?.names.length ?? 0,
      morphTargetCount: morphTransfer?.targetCount ?? 0,
      morphActiveVertices: morphTransfer?.activeVertices.length ?? 0,
      morphTotalEntries: morphTransfer?.totalEntries ?? 0,
    });
  }

  function evaluate(
    request: IHumanParametricShapeRequest,
  ): IHumanParametricShapeFrame {
    if (request.modeA !== undefined && modeA === null)
      throw new Error("parametric session has no Mode-A owners configured");
    if (request.modeB !== undefined && modeB === null)
      throw new Error("parametric session has no Mode-B basis configured");

    const onDiagnostics:
      | ((diagnostics: IHumanParametricShapeDiagnostics) => void)
      | undefined = request.onDiagnostics;
    const modeADiag: IHumanModeADiagnostics | undefined =
      onDiagnostics === undefined
        ? undefined
        : {
            ownersEvaluated: 0,
            ownersVerbatim: 0,
            stationsEvaluated: 0,
          };
    const portBandDiag: IHumanPortBandDiagnostics | undefined =
      onDiagnostics === undefined ? undefined : { verticesBlended: 0 };
    const modeBDiag: IHumanModeBDiagnostics | undefined =
      onDiagnostics === undefined ? undefined : { componentsActive: 0 };
    const morphDiag: IHumanTangentFrameDiagnostics | undefined =
      onDiagnostics === undefined
        ? undefined
        : {
            activeVerticesEvaluated: 0,
            targetsReconstructed: 0,
            entriesReconstructed: 0,
          };

    // Adapt native fields once when the native Mode-A adapter is configured.
    const adaptedNative: IHumanNativeModeAAdaptResult | null =
      request.nativeFields !== undefined && nativeAdapter !== null
        ? nativeAdapter.adapt(request.nativeFields)
        : null;

    // Start from the exact neutral master positions.
    outPositions.set(masterPositions);
    let shapeChanged: boolean = false;
    let modeAVerticesWritten: number = 0;

    const effectiveModeA: IHumanModeAUpdate | undefined =
      request.modeA !== undefined
        ? request.modeA
        : adaptedNative !== null && !adaptedNative.identity
          ? adaptedNative.modeA
          : undefined;

    if (effectiveModeA !== undefined && modeA !== null && modeAScratch !== null) {
      const scatter: IHumanShapeScatter = modeA.evaluate(
        effectiveModeA,
        modeAScratch,
        modeADiag,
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
          modeAVerticesWritten += 1;
          outPositions[vo] = px;
          outPositions[vo + 1] = py;
          outPositions[vo + 2] = pz;
        }
      }
      if (shapeChanged && portBlend !== null)
        portBlend.blend(outPositions, masterPositions, portBandDiag);
    }

    let modeBResult: IHumanModeBResult | null = null;
    if (request.modeB !== undefined && modeB !== null) {
      modeBResult = modeB.apply(
        outPositions,
        request.modeB,
        outPositions,
        modeBDiag,
      );
      if (!modeBResult.identity) shapeChanged = true;
    }

    // Resolve live skeleton frames when requested, adapted from nativeFields,
    // or shifted by Mode-B joint offsets. Neutral nativeFields reuse the cached
    // neutral skeleton directly without flagging skeletonChanged.
    let explicitFrames:
      | ReadonlyMap<string, IAutoMovieHumanSegmentFrame>
      | undefined;
    if (request.skeletonFrames !== undefined) {
      explicitFrames =
        skeletonConfig !== undefined &&
        request.skeletonFrames === skeletonConfig.baseFrames
          ? undefined
          : request.skeletonFrames;
    } else if (adaptedNative !== null) {
      explicitFrames = adaptedNative.skeletonIdentity
        ? undefined
        : adaptedNative.frames;
    } else if (request.nativeFields !== undefined) {
      explicitFrames = extractHumanNativeSkeleton(request.nativeFields).frames;
    }

    const hasJointOffsets: boolean =
      modeBResult !== null && modeBResult.jointOffsets.size > 0;
    const skeletonChanged: boolean =
      explicitFrames !== undefined || hasJointOffsets;

    let skeletonUpdate: IHumanParametricSkeletonUpdate | null = null;
    let skeletonResynced: boolean = false;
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
        skeletonResynced = true;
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
        ? morphTransfer.transfer(
            outPositions,
            outNormals,
            !shapeChanged,
            morphDiag,
          )
        : undefined;

    if (onDiagnostics !== undefined) {
      onDiagnostics({
        identity,
        shapeChanged,
        skeletonChanged,
        nativeAdapted: adaptedNative !== null,
        modeAOwnersEvaluated: modeADiag!.ownersEvaluated,
        modeAOwnersVerbatim: modeADiag!.ownersVerbatim,
        modeAStationsEvaluated: modeADiag!.stationsEvaluated,
        modeAVerticesWritten,
        portBandVerticesBlended: portBandDiag!.verticesBlended,
        modeBComponentsActive: modeBDiag!.componentsActive,
        normalTrianglesAccumulated: shapeChanged ? triangleCount : 0,
        normalVerticesNormalized: shapeChanged ? vertexCount : 0,
        morphActiveVerticesEvaluated: morphDiag!.activeVerticesEvaluated,
        morphTargetsReconstructed: morphDiag!.targetsReconstructed,
        morphEntriesReconstructed: morphDiag!.entriesReconstructed,
        skeletonResynced,
      });
    }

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
    nativeAdapter,
    modeB,
    morphTransfer,
    evaluate,
  };
}
