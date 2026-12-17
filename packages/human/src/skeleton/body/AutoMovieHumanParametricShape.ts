import type {
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanNativeFields,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentLengthSpec,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { applyHumanExtremityEdit } from "../../internal/native-body/segment-lengths/applyHumanExtremityEdit";
import type { IHumanModeACoverageEntry } from "../../internal/parametric-shape/IHumanModeACoverageEntry";
import type { IHumanModeAEvaluator } from "../../internal/parametric-shape/IHumanModeAEvaluator";
import type { IHumanModeAMaster } from "../../internal/parametric-shape/IHumanModeAMaster";
import type { IHumanModeAOwnerSpec } from "../../internal/parametric-shape/IHumanModeAOwnerSpec";
import type { IHumanModeAOwnerUpdate } from "../../internal/parametric-shape/IHumanModeAOwnerUpdate";
import type { IHumanModeAStationDomain } from "../../internal/parametric-shape/IHumanModeAStationDomain";
import type { IHumanModeAUpdate } from "../../internal/parametric-shape/IHumanModeAUpdate";
import type { IHumanModeBBasis } from "../../internal/parametric-shape/IHumanModeBBasis";
import type { IHumanModeBBasisEntry } from "../../internal/parametric-shape/IHumanModeBBasisEntry";
import type { IHumanModeBEvaluator } from "../../internal/parametric-shape/IHumanModeBEvaluator";
import type { IHumanModeBResult } from "../../internal/parametric-shape/IHumanModeBResult";
import type { IHumanModeBSampleOptions } from "../../internal/parametric-shape/IHumanModeBSampleOptions";
import type { IHumanModeBSampleVariant } from "../../internal/parametric-shape/IHumanModeBSampleVariant";
import type { IHumanNativeEditCoverage } from "../../internal/parametric-shape/IHumanNativeEditCoverage";
import type { IHumanNativeModeAAdaptResult } from "../../internal/parametric-shape/IHumanNativeModeAAdaptResult";
import type { IHumanNativeModeAAdapter } from "../../internal/parametric-shape/IHumanNativeModeAAdapter";
import type { IHumanNativeModeACalibration } from "../../internal/parametric-shape/IHumanNativeModeACalibration";
import type { IHumanNativeModeAConfig } from "../../internal/parametric-shape/IHumanNativeModeAConfig";
import type { IHumanNativeShapeProvider } from "../../internal/parametric-shape/IHumanNativeShapeProvider";
import type { IHumanNativeSkeletonReference } from "../../internal/parametric-shape/IHumanNativeSkeletonReference";
import type { IHumanNativeSkeletonRest } from "../../internal/parametric-shape/IHumanNativeSkeletonRest";
import type { IHumanParametricShapeDiagnostics } from "../../internal/parametric-shape/IHumanParametricShapeDiagnostics";
import type { IHumanParametricShapeEvaluator } from "../../internal/parametric-shape/IHumanParametricShapeEvaluator";
import type { IHumanParametricShapeFrame } from "../../internal/parametric-shape/IHumanParametricShapeFrame";
import type { IHumanParametricShapeInput } from "../../internal/parametric-shape/IHumanParametricShapeInput";
import type { IHumanParametricShapePrepareDiagnostics } from "../../internal/parametric-shape/IHumanParametricShapePrepareDiagnostics";
import type { IHumanParametricShapeRequest } from "../../internal/parametric-shape/IHumanParametricShapeRequest";
import type { IHumanParametricSkeletonUpdate } from "../../internal/parametric-shape/IHumanParametricSkeletonUpdate";
import type { IHumanShapeScatter } from "../../internal/parametric-shape/IHumanShapeScatter";
import type { IHumanTangentFrameTargetDelta } from "../../internal/parametric-shape/IHumanTangentFrameTargetDelta";
import type { IHumanTangentFrameTargetInput } from "../../internal/parametric-shape/IHumanTangentFrameTargetInput";
import type { IHumanTangentFrameTransfer } from "../../internal/parametric-shape/IHumanTangentFrameTransfer";
import { extractHumanModeAStationDomains } from "../../internal/parametric-shape/extractHumanModeAStationDomains";
import { extractHumanNativeSkeleton } from "../../internal/parametric-shape/extractHumanNativeSkeleton";
import { masterFromPreparedHumanSkin } from "../../internal/parametric-shape/masterFromPreparedHumanSkin";
import { prepareHumanMeasuredBind } from "../../internal/parametric-shape/prepareHumanMeasuredBind";
import { prepareHumanModeAEvaluator } from "../../internal/parametric-shape/prepareHumanModeAEvaluator";
import { prepareHumanModeBEvaluator } from "../../internal/parametric-shape/prepareHumanModeBEvaluator";
import { prepareHumanNativeModeAAdapter } from "../../internal/parametric-shape/prepareHumanNativeModeAAdapter";
import { prepareHumanParametricShape } from "../../internal/parametric-shape/prepareHumanParametricShape";
import { prepareHumanTangentFrameTransfer } from "../../internal/parametric-shape/prepareHumanTangentFrameTransfer";
import { recoverHumanModeAStationDomain } from "../../internal/parametric-shape/recoverHumanModeAStationDomain";
import { sampleHumanModeBBasis } from "../../internal/parametric-shape/sampleHumanModeBBasis";
import { syncHumanParametricSkeleton } from "../../internal/parametric-shape/syncHumanParametricSkeleton";
import type { IHumanJawRig } from "../../internal/skin-rig/IHumanJawRig";

/**
 * Real-time fixed-topology parametric human shape evaluation (#5154).
 *
 * Composes Mode-A analytic wall evaluation (including closed-form native field
 * adaptation and observed station-domain recovery), smooth quintic Hermite
 * port-band transitions, Mode-B linear shape basis evaluation, tangent-frame
 * morph delta transport and wall-coupled skeleton/jaw rest-frame
 * synchronization without re-realizing B-rep topology or re-transferring skin
 * weights.
 *
 * Supply the same shape provider for preparation and standalone extraction
 * on a native master. The provider binds each edit to the master's measured
 * chain, caliper stations and local material paths.
 */
export namespace AutoMovieHumanParametricShape {
  export type IMaster = IHumanModeAMaster;
  export type IModeAStationDomain = IHumanModeAStationDomain;
  export type IModeAOwnerSpec = IHumanModeAOwnerSpec;
  export type IModeAOwnerUpdate = IHumanModeAOwnerUpdate;
  export type IModeAUpdate = IHumanModeAUpdate;
  export type IModeACoverageEntry = IHumanModeACoverageEntry;
  export type IModeAEvaluator = IHumanModeAEvaluator;
  export type IShapeScatter = IHumanShapeScatter;
  export type INativeModeACalibration = IHumanNativeModeACalibration;
  export type INativeShapeProvider = IHumanNativeShapeProvider;
  export type INativeModeAConfig = IHumanNativeModeAConfig;
  export type INativeModeAAdaptResult = IHumanNativeModeAAdaptResult;
  export type INativeEditCoverage = IHumanNativeEditCoverage;
  export type INativeModeAAdapter = IHumanNativeModeAAdapter;
  export type INativeSkeletonReference = IHumanNativeSkeletonReference;
  export type IModeBBasisEntry = IHumanModeBBasisEntry;
  export type IModeBBasis = IHumanModeBBasis;
  export type IModeBResult = IHumanModeBResult;
  export type IModeBEvaluator = IHumanModeBEvaluator;
  export type IModeBSampleVariant = IHumanModeBSampleVariant;
  export type IModeBSampleOptions = IHumanModeBSampleOptions;
  export type ITangentFrameTargetInput = IHumanTangentFrameTargetInput;
  export type ITangentFrameTargetDelta = IHumanTangentFrameTargetDelta;
  export type ITangentFrameTransfer = IHumanTangentFrameTransfer;
  export type INativeSkeletonRest = IHumanNativeSkeletonRest;
  export type IJawRig = IHumanJawRig;
  export type ISkeletonUpdate = IHumanParametricSkeletonUpdate;
  export type IInput = IHumanParametricShapeInput;
  export type IPrepareDiagnostics = IHumanParametricShapePrepareDiagnostics;
  export type IRequest = IHumanParametricShapeRequest;
  export type IDiagnostics = IHumanParametricShapeDiagnostics;
  export type IFrame = IHumanParametricShapeFrame;
  export type IEvaluator = IHumanParametricShapeEvaluator;

  /** Prepare the bind reader for one measured chain and its local landmarks. */
  export function prepareBind(
    spec: IAutoMovieHumanSegmentLengthSpec,
  ): INativeShapeProvider["extractSkeleton"] {
    return prepareHumanMeasuredBind(spec);
  }

  /** Supply the master's provider for native fields. Mesh-only sessions need none. */
  export function prepare(
    input: IInput,
    provider?: INativeShapeProvider,
  ): IEvaluator {
    return prepareHumanParametricShape(input, provider);
  }

  /**
   * Transfer registered hand and foot changes onto a mirrored neutral bind.
   * Supply the result to `evaluate({ nativeFields })`. Both observations use
   * the same clinical landmarks. Their ratios drive joint spacings, without
   * equating a skin measurement to a bone length or fitting an absolute size.
   *
   * @param base Complete neutral fields including native joint separations in mm.
   * @param reference Neutral subject's corresponding anatomical observations.
   * @param target Updated observations. Omitted hands or feet retain their bind.
   * @returns Fields borrowing untouched values from `base`. Treat both as immutable.
   * @throws Error for missing measurements, invalid scales, different left/right
   *   ratios, independent palm and hand length ratios, changed ankle height,
   *   or independent foot assembly.
   */
  export function editExtremities(
    base: IAutoMovieHumanNativeFields,
    reference: IAutoMovieHumanExtremityDimensions,
    target: IAutoMovieHumanExtremityDimensions,
  ): IAutoMovieHumanNativeFields {
    const lengths: typeof base.lengths = applyHumanExtremityEdit(
      base.lengths,
      reference,
      target,
    );
    return lengths === base.lengths ? base : { ...base, lengths };
  }

  /** Prepare the closed-form native fields to Mode-A and skeleton adapter. */
  export function prepareNativeModeA(
    config: INativeModeAConfig,
    provider: INativeShapeProvider,
  ): INativeModeAAdapter {
    return prepareHumanNativeModeAAdapter(config, provider);
  }

  /** Prepare the Mode-A analytic material-coordinate wall evaluator. */
  export function prepareModeA(
    master: IMaster,
    owners: ReadonlyMap<string, IModeAOwnerSpec>,
  ): IModeAEvaluator {
    return prepareHumanModeAEvaluator(master, owners);
  }

  /** Extract observed millimetre station domains from raw unnormalized coordinates. */
  export function extractStationDomains(
    coordinates: ArrayLike<number>,
    owners: readonly string[],
  ): Map<string, IModeAStationDomain> {
    return extractHumanModeAStationDomains(coordinates, owners);
  }

  /** Recover an owner's observed millimetre station domain from normalized coordinates. */
  export function recoverStationDomain(
    master: IMaster,
    ownerName: string,
    reference: IAutoMovieViewAxis.IAxis,
    searchDomain: IModeAStationDomain,
  ): IModeAStationDomain {
    return recoverHumanModeAStationDomain(
      master,
      ownerName,
      reference,
      searchDomain,
    );
  }

  /** Build a zero-boxing master descriptor from an `IAutoMovieHumanPreparedSkin`. */
  export function masterFromPreparedSkin(
    skin: IAutoMovieHumanPreparedSkin,
    stationDomains?:
      | ReadonlyMap<string, IModeAStationDomain>
      | Readonly<Record<string, IModeAStationDomain>>,
  ): IInput["master"] {
    return masterFromPreparedHumanSkin(skin, stationDomains);
  }

  /** Prepare the Mode-B linear shape-basis evaluator over a fixed master topology. */
  export function prepareModeB(
    masterPositions: ArrayLike<number>,
    basis: IModeBBasis,
  ): IModeBEvaluator {
    return prepareHumanModeBEvaluator(masterPositions, basis);
  }

  /** Sample realized variant surfaces onto a fixed master topology as a Mode-B basis bank. */
  export function sampleModeBBasis(
    master: IMaster,
    variants: readonly IModeBSampleVariant[],
    options?: IModeBSampleOptions,
  ): IModeBBasis {
    return sampleHumanModeBBasis(master, variants, options);
  }

  /** Prepare a tangent-frame morph-delta transporter over a fixed master mesh. */
  export function prepareMorphTransfer(
    input: ITangentFrameTargetInput,
  ): ITangentFrameTransfer {
    return prepareHumanTangentFrameTransfer(input);
  }

  /** Extract exact segment rest frames (optionally with wall-coupled eye shift). */
  export function extractSkeleton(
    fields: IAutoMovieHumanNativeFields,
    reference: INativeSkeletonReference | undefined,
    provider: INativeShapeProvider,
  ): INativeSkeletonRest {
    return extractHumanNativeSkeleton(fields, reference, provider);
  }

  /**
   * Derive bone rest transforms and clinical rest frames. Use the prepared
   * skin's left frame convention when the two sides are measured separately.
   */
  export function syncSkeleton(
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    jaw: IJawRig,
    baseFrames?: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    skeletonId?: string,
    leftFrames?: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  ): ISkeletonUpdate {
    return syncHumanParametricSkeleton(
      frames,
      jaw,
      baseFrames,
      skeletonId,
      leftFrames,
    );
  }
}
