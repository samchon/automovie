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
import type { IHumanNativeShapeProvider } from "./IHumanNativeShapeProvider";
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
import type { IHumanVertexTriangleAdjacency } from "./IHumanVertexTriangleAdjacency";
import { buildHumanVertexTriangleAdjacency } from "./buildHumanVertexTriangleAdjacency";
import { computeHumanAreaWeightedNormals } from "./computeHumanAreaWeightedNormals";
import { computePartialHumanAreaWeightedNormals } from "./computePartialHumanAreaWeightedNormals";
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
  provider?: IHumanNativeShapeProvider,
): IHumanParametricShapeEvaluator {
  function requiredProvider(): IHumanNativeShapeProvider {
    if (provider === undefined)
      throw new Error("Native fields require the master topology's shape provider");
    return provider;
  }
  const nativeProvider = input.native === undefined
    ? undefined
    : requiredProvider();
  if (input.master.positions.length % 3 !== 0)
    throw new Error("parametric master positions must pack complete xyz triples");
  const vertexCount: number = input.master.positions.length / 3;
  if (input.master.normals.length !== 3 * vertexCount)
    throw new Error("parametric master normals length must match positions");
  if (input.master.indices.length % 3 !== 0)
    throw new Error("parametric master indices must pack triangles");

  const masterPositions: Float64Array = Float64Array.from(
    input.master.positions,
  );
  const masterNormals: Float64Array = Float64Array.from(input.master.normals);
  const indices: Uint32Array = Uint32Array.from(input.master.indices);

  const nativeAdapter: IHumanNativeModeAAdapter | null =
    input.native !== undefined && nativeProvider !== undefined
      ? prepareHumanNativeModeAAdapter(
          {
            ...input.native,
            servedOwners: input.native.servedOwners ?? input.master.owners,
          },
          nativeProvider,
        )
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
          skeletonConfig.baseLeftFrames,
        )
      : null;

  // Reusable per-frame buffers (zero allocations during interactive drags).
  const outPositions: Float64Array = new Float64Array(masterPositions);
  const outNormals: Float64Array = new Float64Array(masterNormals);
  const positions: Float64Array = new Float64Array(masterPositions);
  const normals: Float64Array = new Float64Array(masterNormals);
  let publishedShapeNeutral: boolean = true;
  let morphWritten: boolean = false;
  const modeAScratch: Float64Array | null =
    modeA !== null && modeA.evaluateActive === undefined
      ? new Float64Array(3 * modeA.covered)
      : null;
  const triangleCount: number = indices.length / 3;
  const adjacency: IHumanVertexTriangleAdjacency =
    buildHumanVertexTriangleAdjacency(vertexCount, indices);

  // Verify once whether masterNormals equals exact area-weighted normals so
  // partial 1-ring recomputation stays bit-identical to full recomputation even
  // if a caller supplies custom non-area-weighted neutral normals.
  const computedNeutralNormals: Float64Array = new Float64Array(
    3 * vertexCount,
  );
  computeHumanAreaWeightedNormals(
    masterPositions,
    indices,
    computedNeutralNormals,
  );
  let normalsDifferFromComputed: boolean = false;
  for (let i: number = 0; i < masterNormals.length; ++i) {
    if (!Object.is(masterNormals[i], computedNeutralNormals[i])) {
      normalsDifferFromComputed = true;
      break;
    }
  }
  const baseEditedNormals: Float64Array = normalsDifferFromComputed
    ? computedNeutralNormals
    : masterNormals;

  // Per-session incremental dirty tracking (no global state, zero drag allocs).
  const dirtyPosStamp: Uint32Array = new Uint32Array(vertexCount);
  let dirtyPosList: Uint32Array = new Uint32Array(vertexCount);
  let prevDirtyPosList: Uint32Array = new Uint32Array(vertexCount);
  let dirtyPosGen: number = 0;
  let prevDirtyPosCount: number = 0;
  let prevAllPosDirty: boolean = false;

  const dirtyNormStamp: Uint32Array = new Uint32Array(vertexCount);
  let dirtyNormList: Uint32Array = new Uint32Array(vertexCount);
  let prevDirtyNormList: Uint32Array = new Uint32Array(vertexCount);
  let dirtyNormGen: number = 0;
  let prevDirtyNormCount: number = 0;
  let prevAllNormDirty: boolean = false;
  let outNormalsIsMaster: boolean = true;

  const activeOwnerMask: Uint8Array = new Uint8Array(
    input.master.owners.length,
  );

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
    // The previous and current lists exchange storage during evaluation.
    // Publish their union only after all consumers accept the new frame.
    const oldPositions: Uint32Array = prevDirtyPosList;
    const oldNormals: Uint32Array = prevDirtyNormList;
    const oldPosCount: number = prevDirtyPosCount;
    const oldNormCount: number = prevDirtyNormCount;
    const fullPositions: boolean = prevAllPosDirty;
    const fullNormals: boolean = prevAllNormDirty;
    morphWritten = false;
    try {
      const frame: IHumanParametricShapeFrame = evaluateCandidate(request);
      if (fullPositions || prevAllPosDirty) positions.set(outPositions);
      else {
        publish(positions, outPositions, oldPositions, oldPosCount);
        publish(positions, outPositions, prevDirtyPosList, prevDirtyPosCount);
      }
      if (fullNormals || prevAllNormDirty || normalsDifferFromComputed)
        normals.set(outNormals);
      else {
        publish(normals, outNormals, oldNormals, oldNormCount);
        publish(normals, outNormals, prevDirtyNormList, prevDirtyNormCount);
      }
      return frame;
    } catch (error) {
      prevAllPosDirty = true;
      // Keep the published normal support for another rollback. Rebuilding
      // every morph would round-trip even untouched neutral entries through TBN.
      outNormals.set(normals);
      outNormalsIsMaster = publishedShapeNeutral || !normalsDifferFromComputed;
      if (prevDirtyNormList !== oldNormals) {
        dirtyNormList = prevDirtyNormList;
        prevDirtyNormList = oldNormals;
      }
      prevDirtyNormCount = oldNormCount;
      prevAllNormDirty = fullNormals;
      if (morphWritten) {
        if (
          !publishedShapeNeutral &&
          !fullNormals &&
          morphTransfer?.transferActive
        )
          morphTransfer.transferActive(positions, normals, oldNormals, oldNormCount);
        else morphTransfer?.transfer(positions, normals, publishedShapeNeutral);
      }
      throw error;
    }
  }

  function evaluateCandidate(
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

    // An explicit owner update and explicit frames supersede the corresponding
    // native inputs. Read a live field supplier at most once and only on demand.
    const needsOwners: boolean =
      nativeAdapter !== null && request.modeA === undefined;
    const needsFrames: boolean =
      skeletonConfig !== undefined && request.skeletonFrames === undefined;
    const nativeFields: IHumanParametricShapeRequest["nativeFields"] =
      needsOwners || needsFrames ||
      (request.modeA === undefined && request.skeletonFrames === undefined)
        ? request.nativeFields : undefined;
    if (nativeFields !== undefined && nativeAdapter === null && !needsFrames)
      throw new Error("native fields require a native adapter or full construction");
    const extractedFrames = nativeFields !== undefined && nativeAdapter === null
      ? extractHumanNativeSkeleton(nativeFields, undefined, requiredProvider()).frames
      : undefined;
    const adaptedNative: IHumanNativeModeAAdaptResult | null =
      nativeFields !== undefined && nativeAdapter !== null
        ? nativeAdapter.adapt(nativeFields)
        : null;

    // Restore only vertices modified on the previous frame back to neutral.
    if (prevAllPosDirty) {
      outPositions.set(masterPositions);
      prevAllPosDirty = false;
      prevDirtyPosCount = 0;
    } else if (prevDirtyPosCount > 0) {
      for (let i: number = 0; i < prevDirtyPosCount; ++i) {
        const vo: number = 3 * prevDirtyPosList[i]!;
        outPositions[vo] = masterPositions[vo]!;
        outPositions[vo + 1] = masterPositions[vo + 1]!;
        outPositions[vo + 2] = masterPositions[vo + 2]!;
      }
      prevDirtyPosCount = 0;
    }

    dirtyPosGen += 1;
    if (dirtyPosGen === 0xffffffff) {
      dirtyPosStamp.fill(0);
      dirtyPosGen = 1;
    }
    let dirtyPosCount: number = 0;
    let allPosDirty: boolean = false;
    let shapeChanged: boolean = false;
    let modeAVerticesWritten: number = 0;

    const effectiveModeA: IHumanModeAUpdate | undefined =
      request.modeA !== undefined
        ? request.modeA
        : adaptedNative !== null && !adaptedNative.identity
          ? adaptedNative.modeA
          : undefined;

    if (effectiveModeA !== undefined && modeA !== null) {
      if (modeA.evaluateActive !== undefined) {
        dirtyPosCount = modeA.evaluateActive(
          effectiveModeA,
          outPositions,
          dirtyPosStamp,
          dirtyPosGen,
          dirtyPosList,
          dirtyPosCount,
          activeOwnerMask,
          modeADiag,
        );
        modeAVerticesWritten = dirtyPosCount;
        if (dirtyPosCount > 0) {
          shapeChanged = true;
          if (portBlend !== null) {
            if (portBlend.blendActive !== undefined) {
              dirtyPosCount = portBlend.blendActive(
                outPositions,
                masterPositions,
                activeOwnerMask,
                dirtyPosStamp,
                dirtyPosGen,
                dirtyPosList,
                dirtyPosCount,
                portBandDiag,
              );
            } else {
              portBlend.blend(outPositions, masterPositions, portBandDiag);
              allPosDirty = true;
            }
          }
        }
      } else if (modeAScratch !== null) {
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
            if (dirtyPosStamp[v] !== dirtyPosGen) {
              dirtyPosStamp[v] = dirtyPosGen;
              dirtyPosList[dirtyPosCount] = v;
              dirtyPosCount += 1;
            }
          }
        }
        if (shapeChanged && portBlend !== null) {
          portBlend.blend(outPositions, masterPositions, portBandDiag);
          allPosDirty = true;
        }
      }
    }

    let modeBResult: IHumanModeBResult | null = null;
    if (request.modeB !== undefined && modeB !== null) {
      if (modeB.applyActive !== undefined) {
        const applied: {
          readonly result: IHumanModeBResult;
          readonly dirtyCount: number;
          readonly allDirty: boolean;
        } = modeB.applyActive(
          outPositions,
          request.modeB,
          dirtyPosStamp,
          dirtyPosGen,
          dirtyPosList,
          dirtyPosCount,
          modeBDiag,
        );
        modeBResult = applied.result;
        dirtyPosCount = applied.dirtyCount;
        if (applied.allDirty) allPosDirty = true;
      } else {
        modeBResult = modeB.apply(
          outPositions,
          request.modeB,
          outPositions,
          modeBDiag,
        );
        if (!modeBResult.identity) allPosDirty = true;
      }
      if (!modeBResult.identity) shapeChanged = true;
    }

    if (allPosDirty) {
      prevAllPosDirty = true;
      prevDirtyPosCount = 0;
    } else if (dirtyPosCount > 0) {
      const tmpPos: Uint32Array = prevDirtyPosList;
      prevDirtyPosList = dirtyPosList;
      dirtyPosList = tmpPos;
      prevDirtyPosCount = dirtyPosCount;
      prevAllPosDirty = false;
    }

    // Resolve live skeleton frames when requested, adapted from nativeFields,
    // or shifted by Mode-B joint offsets. Neutral nativeFields reuse the cached
    // neutral skeleton directly without flagging skeletonChanged.
    let explicitFrames:
      | ReadonlyMap<string, IAutoMovieHumanSegmentFrame>
      | undefined;
    if (skeletonConfig === undefined) {
      explicitFrames = undefined;
    } else if (request.skeletonFrames !== undefined) {
      explicitFrames =
        skeletonConfig !== undefined &&
        request.skeletonFrames === skeletonConfig.baseFrames
          ? undefined
          : request.skeletonFrames;
    } else if (adaptedNative !== null) {
      explicitFrames = adaptedNative.skeletonIdentity
        ? undefined
        : adaptedNative.frames;
    } else if (extractedFrames !== undefined) {
      explicitFrames = extractedFrames;
      if (sameRestFrames(explicitFrames, skeletonConfig.baseFrames))
        throw new Error(
          "Unchanged bind without a native reference. Omit nativeFields for neutral or supply a calibrated adapter for tissue edits.",
        );
    }

    const leftFrames = skeletonConfig === undefined
      ? undefined
      : (request.leftFrames ?? skeletonConfig.baseLeftFrames);
    const hasJointOffsets: boolean =
      modeBResult !== null && modeBResult.jointOffsets.size > 0;
    const skeletonChanged: boolean =
      explicitFrames !== undefined ||
        leftFrames !== skeletonConfig?.baseLeftFrames ||
        hasJointOffsets;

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
          leftFrames,
        );
        skeletonResynced = true;
      } else {
        skeletonUpdate = neutralSkeleton;
      }
    }

    const identity: boolean = !shapeChanged && !skeletonChanged;
    if (identity && adaptedNative !== null && !adaptedNative.identity)
      throw new Error(
        Array.from(adaptedNative.edits.keys()).join(", ") +
        " have no effect on this master and require full construction",
      );
    let normalTrianglesAccumulated: number = 0;
    let normalVerticesNormalized: number = 0;
    let usedFullNormals: boolean = false;

    if (!shapeChanged) {
      if (prevAllNormDirty || !outNormalsIsMaster) {
        outNormals.set(masterNormals);
        prevAllNormDirty = false;
        prevDirtyNormCount = 0;
        outNormalsIsMaster = true;
      } else if (prevDirtyNormCount > 0) {
        for (let i: number = 0; i < prevDirtyNormCount; ++i) {
          const vo: number = 3 * prevDirtyNormList[i]!;
          outNormals[vo] = masterNormals[vo]!;
          outNormals[vo + 1] = masterNormals[vo + 1]!;
          outNormals[vo + 2] = masterNormals[vo + 2]!;
        }
        prevDirtyNormCount = 0;
      }
    } else if (allPosDirty || prevDirtyPosCount > vertexCount / 2) {
      computeHumanAreaWeightedNormals(outPositions, indices, outNormals);
      normalTrianglesAccumulated = triangleCount;
      normalVerticesNormalized = vertexCount;
      prevAllNormDirty = true;
      prevDirtyNormCount = 0;
      outNormalsIsMaster = !normalsDifferFromComputed;
      usedFullNormals = true;
    } else {
      // Expand dirty positions by closed 1-ring via incident triangles.
      dirtyNormGen += 1;
      if (dirtyNormGen === 0xffffffff) {
        dirtyNormStamp.fill(0);
        dirtyNormGen = 1;
      }
      let dirtyNormCount: number = 0;
      const halfVertices: number = vertexCount / 2;
      const adjStarts: Uint32Array = adjacency.starts;
      const adjTris: Uint32Array = adjacency.triangles;
      for (let i: number = 0; i < prevDirtyPosCount; ++i) {
        const v: number = prevDirtyPosList[i]!;
        if (dirtyNormStamp[v] !== dirtyNormGen) {
          dirtyNormStamp[v] = dirtyNormGen;
          dirtyNormList[dirtyNormCount] = v;
          dirtyNormCount += 1;
        }
        const tStart: number = adjStarts[v]!;
        const tEnd: number = adjStarts[v + 1]!;
        for (let e: number = tStart; e < tEnd; ++e) {
          const base: number = 3 * adjTris[e]!;
          const a: number = indices[base]!;
          const b: number = indices[base + 1]!;
          const c: number = indices[base + 2]!;
          if (dirtyNormStamp[a] !== dirtyNormGen) {
            dirtyNormStamp[a] = dirtyNormGen;
            dirtyNormList[dirtyNormCount] = a;
            dirtyNormCount += 1;
          }
          if (dirtyNormStamp[b] !== dirtyNormGen) {
            dirtyNormStamp[b] = dirtyNormGen;
            dirtyNormList[dirtyNormCount] = b;
            dirtyNormCount += 1;
          }
          if (dirtyNormStamp[c] !== dirtyNormGen) {
            dirtyNormStamp[c] = dirtyNormGen;
            dirtyNormList[dirtyNormCount] = c;
            dirtyNormCount += 1;
          }
        }
        if (dirtyNormCount > halfVertices) break;
      }

      if (dirtyNormCount > halfVertices) {
        computeHumanAreaWeightedNormals(outPositions, indices, outNormals);
        normalTrianglesAccumulated = triangleCount;
        normalVerticesNormalized = vertexCount;
        prevAllNormDirty = true;
        prevDirtyNormCount = 0;
        outNormalsIsMaster = !normalsDifferFromComputed;
        usedFullNormals = true;
      } else {
        if (
          prevAllNormDirty ||
          (normalsDifferFromComputed &&
          outNormalsIsMaster)
        ) {
          outNormals.set(baseEditedNormals);
          prevAllNormDirty = false;
          prevDirtyNormCount = 0;
          outNormalsIsMaster = !normalsDifferFromComputed;
        } else if (prevDirtyNormCount > 0) {
          for (let i: number = 0; i < prevDirtyNormCount; ++i) {
            const u: number = prevDirtyNormList[i]!;
            if (dirtyNormStamp[u] === dirtyNormGen) continue;
            const uo: number = 3 * u;
            outNormals[uo] = baseEditedNormals[uo]!;
            outNormals[uo + 1] = baseEditedNormals[uo + 1]!;
            outNormals[uo + 2] = baseEditedNormals[uo + 2]!;
          }
        }
        normalTrianglesAccumulated = computePartialHumanAreaWeightedNormals(
          outPositions,
          indices,
          adjacency,
          dirtyNormList,
          dirtyNormCount,
          outNormals,
        );
        normalVerticesNormalized = dirtyNormCount;
        const tmpNorm: Uint32Array = prevDirtyNormList;
        prevDirtyNormList = dirtyNormList;
        dirtyNormList = tmpNorm;
        prevDirtyNormCount = dirtyNormCount;
        prevAllNormDirty = false;
      }
    }

    morphWritten = morphTransfer !== null;
    const morphDeltas: readonly IHumanTangentFrameTargetDelta[] | undefined =
      morphTransfer !== null
        ? !shapeChanged
          ? morphTransfer.transfer(outPositions, outNormals, true, morphDiag)
          : usedFullNormals || morphTransfer.transferActive === undefined
            ? morphTransfer.transfer(outPositions, outNormals, false, morphDiag)
            : morphTransfer.transferActive(
                outPositions,
                outNormals,
                prevDirtyNormList,
                prevDirtyNormCount,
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
        normalTrianglesAccumulated,
        normalVerticesNormalized,
        morphActiveVerticesEvaluated: morphDiag!.activeVerticesEvaluated,
        morphTargetsReconstructed: morphDiag!.targetsReconstructed,
        morphEntriesReconstructed: morphDiag!.entriesReconstructed,
        skeletonResynced,
      });
    }

    publishedShapeNeutral = !shapeChanged;
    return {
      positions,
      normals,
      ...(adaptedNative === null ? {} : { nativeEdits: adaptedNative.edits }),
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

function sameRestFrames(
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  base: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
): boolean {
  if (frames.size !== base.size) return false;
  for (const [name, frame] of frames) {
    const other: IAutoMovieHumanSegmentFrame | undefined = base.get(name);
    if (other === undefined) return false;
    if (frame === other) continue;
    for (let i: number = 0; i < 3; ++i) {
      if (frame.origin[i] !== other.origin[i]) return false;
      for (let j: number = 0; j < 3; ++j)
        if (frame.axes[i]![j] !== other.axes[i]![j]) return false;
    }
  }
  return true;
}

function publish(
  target: Float64Array,
  source: Float64Array,
  vertices: Uint32Array,
  count: number,
): void {
  for (let i: number = 0; i < count; ++i) {
    const offset: number = 3 * vertices[i]!;
    target[offset] = source[offset]!;
    target[offset + 1] = source[offset + 1]!;
    target[offset + 2] = source[offset + 2]!;
  }
}
