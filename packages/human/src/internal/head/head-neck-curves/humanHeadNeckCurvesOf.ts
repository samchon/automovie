import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanHeadNeckCurvesClose } from "./humanHeadNeckCurvesClose";
import { humanHeadNeckCurvesDefine } from "./humanHeadNeckCurvesDefine";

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
export function humanHeadNeckCurvesOf(
  input: IAutoMovieHumanHeadNeckCurves.IInputs,
  work?: IAutoMovieHumanHeadNeckCurves.IWork,
): IAutoMovieResult<IAutoMovieHumanHeadNeckCurves.IOutput, IAutoMovieGeometryError, null> {
  const defined = humanHeadNeckCurvesDefine(input, work);
  return defined.success
    ? humanHeadNeckCurvesClose(defined.value, work)
    : defined;
}
