import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanSkeletonLaw,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanSkeletonLawBody } from "./humanSkeletonLawBody";
import { humanSkeletonLawComplete } from "./humanSkeletonLawComplete";

/**
 * Place every bone and retain the actual hand sources that own its joints.
 *
 * @param root Stature and the diagnostic sink; no source chain, event or pole
 *   is read.
 * @param inputs The limbs' inputs in calibration millimetres.
 * @returns Bones in parent-before-child order and their identical sided hand
 *   definitions.
 */
export function humanSkeletonLawDefine(
  root: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanSkeletonLaw.IInputs,
): IAutoMovieResult<IAutoMovieHumanSkeletonLaw.IOutput, IAutoMovieGeometryError, null> {
  const body = humanSkeletonLawBody(root, {
    ...inputs,
    neckBase: inputs.head.skeleton.neckBase,
    neckRadius: inputs.head.skeleton.neckRadius,
  });
  if (!body.success) return body;
  return {
    success: true,
    value: humanSkeletonLawComplete(body.value, inputs.head, root.stature),
  };
}
