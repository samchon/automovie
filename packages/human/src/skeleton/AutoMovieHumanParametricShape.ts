import type {
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IHumanModeACoverageEntry } from "../internal/parametric-shape/IHumanModeACoverageEntry";
import type { IHumanModeAEvaluator } from "../internal/parametric-shape/IHumanModeAEvaluator";
import type { IHumanModeAMaster } from "../internal/parametric-shape/IHumanModeAMaster";
import type { IHumanModeAOwnerSpec } from "../internal/parametric-shape/IHumanModeAOwnerSpec";
import type { IHumanModeAOwnerUpdate } from "../internal/parametric-shape/IHumanModeAOwnerUpdate";
import type { IHumanModeAUpdate } from "../internal/parametric-shape/IHumanModeAUpdate";
import type { IHumanModeBBasis } from "../internal/parametric-shape/IHumanModeBBasis";
import type { IHumanModeBBasisEntry } from "../internal/parametric-shape/IHumanModeBBasisEntry";
import type { IHumanModeBEvaluator } from "../internal/parametric-shape/IHumanModeBEvaluator";
import type { IHumanModeBResult } from "../internal/parametric-shape/IHumanModeBResult";
import type { IHumanModeBSampleOptions } from "../internal/parametric-shape/IHumanModeBSampleOptions";
import type { IHumanModeBSampleVariant } from "../internal/parametric-shape/IHumanModeBSampleVariant";
import type { IHumanNativeSkeletonRest } from "../internal/parametric-shape/IHumanNativeSkeletonRest";
import type { IHumanParametricShapeEvaluator } from "../internal/parametric-shape/IHumanParametricShapeEvaluator";
import type { IHumanParametricShapeFrame } from "../internal/parametric-shape/IHumanParametricShapeFrame";
import type { IHumanParametricShapeInput } from "../internal/parametric-shape/IHumanParametricShapeInput";
import type { IHumanParametricShapeRequest } from "../internal/parametric-shape/IHumanParametricShapeRequest";
import type { IHumanParametricSkeletonUpdate } from "../internal/parametric-shape/IHumanParametricSkeletonUpdate";
import type { IHumanShapeScatter } from "../internal/parametric-shape/IHumanShapeScatter";
import type { IHumanTangentFrameTargetDelta } from "../internal/parametric-shape/IHumanTangentFrameTargetDelta";
import type { IHumanTangentFrameTargetInput } from "../internal/parametric-shape/IHumanTangentFrameTargetInput";
import type { IHumanTangentFrameTransfer } from "../internal/parametric-shape/IHumanTangentFrameTransfer";
import { extractHumanNativeSkeleton } from "../internal/parametric-shape/extractHumanNativeSkeleton";
import { prepareHumanModeAEvaluator } from "../internal/parametric-shape/prepareHumanModeAEvaluator";
import { prepareHumanModeBEvaluator } from "../internal/parametric-shape/prepareHumanModeBEvaluator";
import { prepareHumanParametricShape } from "../internal/parametric-shape/prepareHumanParametricShape";
import { prepareHumanTangentFrameTransfer } from "../internal/parametric-shape/prepareHumanTangentFrameTransfer";
import { sampleHumanModeBBasis } from "../internal/parametric-shape/sampleHumanModeBBasis";
import { syncHumanParametricSkeleton } from "../internal/parametric-shape/syncHumanParametricSkeleton";
import type { IHumanJawRig } from "../internal/skin-rig/IHumanJawRig";

/**
 * Real-time fixed-topology parametric human shape evaluation (#5154).
 *
 * Composes Mode-A analytic wall evaluation, smooth quintic Hermite port-band
 * transitions, Mode-B linear shape basis evaluation, tangent-frame morph delta
 * transport and skeleton rest-frame synchronization without re-realizing B-rep
 * topology or re-transferring skin weights.
 */
export namespace AutoMovieHumanParametricShape {
  export type IMaster = IHumanModeAMaster;
  export type IModeAOwnerSpec = IHumanModeAOwnerSpec;
  export type IModeAOwnerUpdate = IHumanModeAOwnerUpdate;
  export type IModeAUpdate = IHumanModeAUpdate;
  export type IModeACoverageEntry = IHumanModeACoverageEntry;
  export type IModeAEvaluator = IHumanModeAEvaluator;
  export type IShapeScatter = IHumanShapeScatter;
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
  export type IRequest = IHumanParametricShapeRequest;
  export type IFrame = IHumanParametricShapeFrame;
  export type IEvaluator = IHumanParametricShapeEvaluator;

  /** Prepare a unified real-time parametric shape session on one fixed master topology. */
  export function prepare(input: IInput): IEvaluator {
    return prepareHumanParametricShape(input);
  }

  /** Prepare the Mode-A analytic material-coordinate wall evaluator. */
  export function prepareModeA(
    master: IMaster,
    owners: ReadonlyMap<string, IModeAOwnerSpec>,
  ): IModeAEvaluator {
    return prepareHumanModeAEvaluator(master, owners);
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

  /** Extract exact segment rest frames from native fields without building source laws. */
  export function extractSkeleton(
    fields: IAutoMovieHumanF1NativeLaw.IFields,
  ): INativeSkeletonRest {
    return extractHumanNativeSkeleton(fields);
  }

  /** Derive synchronized humanoid bone rest transforms and clinical rest frames. */
  export function syncSkeleton(
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    jaw: IJawRig,
    baseFrames?: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    skeletonId?: string,
  ): ISkeletonUpdate {
    return syncHumanParametricSkeleton(frames, jaw, baseFrames, skeletonId);
  }
}
