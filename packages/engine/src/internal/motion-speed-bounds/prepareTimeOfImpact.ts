import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import type { AutoMovieEngineMotionBound } from "../../geometry/AutoMovieEngineMotionBound";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { prepareRoundImpact } from "../motion-bounds/prepareRoundImpact";

/**
 * Bind two colliders' fixed geometry for continuous time of impact, refusing
 * any pair that is not two spheres or capsules.
 */
export function prepareTimeOfImpact(
  a: IAutoMoviePhysicalShape,
  b: IAutoMoviePhysicalShape,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionBound.IImpactBinding>
  | IAutoMovieEngineRefusal<"pair"> {
  function refuse(axis: string, value: number): IAutoMovieEngineRefusal<"pair"> {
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
