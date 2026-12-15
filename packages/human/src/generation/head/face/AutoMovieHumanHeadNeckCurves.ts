import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanHeadNeckCurvesClose } from "../../../internal/head/head-neck-curves/humanHeadNeckCurvesClose";
import { humanHeadNeckCurvesDefine } from "../../../internal/head/head-neck-curves/humanHeadNeckCurvesDefine";
import { humanHeadNeckCurvesOf } from "../../../internal/head/head-neck-curves/humanHeadNeckCurvesOf";

/**
 * Original lower-head curves for two distinct neck measurements. The retained
 * mean height is an axis-plane centre proxy and the retained posterior skin
 * secant supplies a pose slope, not a measured neck axis. A constant
 * conic-template band closes the axis-normal tape. A separate named-height
 * path lies on the same homothetic native-conic source below it. The adopted
 * affine axis continues below the unchanged normal band. Base front X follows
 * the explicitly closed common radius family, rather than a whole-section
 * maximum relabelled as a midsagittal jugular notch. Neither choice identifies
 * the palpated thyroid point or taut tape contact.
 */
export namespace AutoMovieHumanHeadNeckCurves {
  /**
   * Author a generalized-cylinder band and its named-height base path.
   * Constant radius and affine origin hold as functions, through explicit
   * shared jets in their respective root and physical-station parameters. Its
   * scalar radius is affine in the lower radius and the axis is fixed. The side
   * AP-plane inverse, height spans and integral partition depend on that same
   * trial, so the complete world derivative is not declared affine or convex in
   * radius. Only an actually sampled finite continuous opposite-sign bracket
   * selects a branch; exhaustion is not impossibility. C7 must lie inside the
   * constant band so its existing posterior X and public height remain the same
   * point. The final positive radius and computed target residual are admitted
   * separately from K/K2 accuracy.
   */
  export function of(
    input: IAutoMovieHumanHeadNeckCurves.IInputs,
    work?: IAutoMovieHumanHeadNeckCurves.IWork,
  ): IAutoMovieResult<IAutoMovieHumanHeadNeckCurves.IOutput, IAutoMovieGeometryError, null> {
    return humanHeadNeckCurvesOf(input, work);
  }

  /**
   * Prepare only the independently determined normal band; lower-radius closure
   * is a separate request.
   */
  export function define(
    input: IAutoMovieHumanHeadNeckCurves.IInputs,
    work?: IAutoMovieHumanHeadNeckCurves.IWork,
  ): IAutoMovieResult<IAutoMovieHumanHeadNeckCurves.IDefinition, IAutoMovieGeometryError, null> {
    return humanHeadNeckCurvesDefine(input, work);
  }

  /**
   * Close the unresolved lower-radius family, preserving refusal without
   * replacing the available normal original.
   */
  export function close(
    definition: IAutoMovieHumanHeadNeckCurves.IDefinition,
    work?: IAutoMovieHumanHeadNeckCurves.IWork,
  ): IAutoMovieResult<IAutoMovieHumanHeadNeckCurves.IOutput, IAutoMovieGeometryError, null> {
    return humanHeadNeckCurvesClose(definition, work);
  }
}
