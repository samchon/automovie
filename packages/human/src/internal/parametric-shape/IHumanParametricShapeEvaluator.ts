import type { IHumanModeAEvaluator } from "./IHumanModeAEvaluator";
import type { IHumanModeBEvaluator } from "./IHumanModeBEvaluator";
import type { IHumanNativeModeAAdapter } from "./IHumanNativeModeAAdapter";
import type { IHumanParametricShapeFrame } from "./IHumanParametricShapeFrame";
import type { IHumanParametricShapeRequest } from "./IHumanParametricShapeRequest";
import type { IHumanTangentFrameTransfer } from "./IHumanTangentFrameTransfer";

/**
 * Unified real-time parametric shape session over a fixed master topology
 * (#5154): composes Mode-A wall scaling, smooth quintic Hermite port-band
 * transitions, Mode-B shape basis evaluation, tangent-frame morph delta
 * transport and skeleton rest-frame sync with zero mesh re-realization or skin
 * weight re-transfer.
 */
export interface IHumanParametricShapeEvaluator {
  /** Fixed master mesh vertex count. */
  readonly vertexCount: number;

  /** Underlying Mode-A evaluator, or null when Mode A was not configured. */
  readonly modeA: IHumanModeAEvaluator | null;

  /** Underlying native fields to Mode-A adapter, or null when unconfigured. */
  readonly nativeAdapter: IHumanNativeModeAAdapter | null;

  /** Underlying Mode-B evaluator, or null when Mode B was not configured. */
  readonly modeB: IHumanModeBEvaluator | null;

  /** Underlying tangent-frame transporter, or null when master has no targets. */
  readonly morphTransfer: IHumanTangentFrameTransfer | null;

  /** Evaluate one interactive parametric frame into reused session buffers. */
  evaluate(request: IHumanParametricShapeRequest): IHumanParametricShapeFrame;
}
