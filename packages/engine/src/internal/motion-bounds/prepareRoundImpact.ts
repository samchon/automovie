import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

import type { AutoMovieEngineMotionBound } from "../../geometry/AutoMovieEngineMotionBound";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { bindRoundShapes } from "./bindRoundShapes";
import { prepareRoundShape } from "./prepareRoundShape";

/** Bind a sphere or capsule pair before binding its world paths. */
export function prepareRoundImpact(
  a: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
  b: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionBound.IImpactBinding>
  | IAutoMovieEngineRefusal<"pair"> {
  const first = prepareRoundShape(a, "a");
  if (!first.success) return first;
  const second = prepareRoundShape(b, "b");
  if (!second.success) return second;
  return { success: true, value: bindRoundShapes(first.value, second.value) };
}
