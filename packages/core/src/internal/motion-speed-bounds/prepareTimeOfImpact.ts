import type {
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCoreMotionBound } from "../../geometry/intersection/AutoMovieCoreMotionBound";
import { prepareRoundImpact } from "../motion-bounds/prepareRoundImpact";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";

/**
 * Bind two colliders' fixed geometry for continuous time of impact, refusing
 * any pair that is not two spheres or capsules.
 */
export function prepareTimeOfImpact(
  a: IAutoMoviePhysicalShape,
  b: IAutoMoviePhysicalShape,
):
  | IAutoMovieResult.ISuccess<AutoMovieCoreMotionBound.IImpactBinding, never>
  | IKernelRefusal<"pair"> {
  function refuse(axis: string, value: number): IKernelRefusal<"pair"> {
    return {
      success: false,
      type: "pair",
      axis,
      value,
      feasible: null,
      fix: "Supply two sphere or capsule colliders.",
    };
  }
  if (a.kind !== "sphere" && a.kind !== "capsule") return refuse("a.kind", 0);
  if (b.kind !== "sphere" && b.kind !== "capsule") return refuse("b.kind", 1);
  return prepareRoundImpact(a, b);
}
