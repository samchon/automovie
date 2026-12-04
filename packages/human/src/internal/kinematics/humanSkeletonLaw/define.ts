import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanSkeletonLaw } from "@automovie/interface";

import { body } from "./body";
import { complete } from "./complete";

export function define(
  root: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanSkeletonLaw.IInputs,
): IAutoMovieHumanSkeletonLaw.IOutput {
  return complete(
    body(root, {
      ...inputs,
      neckBase: inputs.head.skeleton.neckBase,
      neckRadius: inputs.head.skeleton.neckRadius,
    }),
    inputs.head,
    root.stature,
  );
}
