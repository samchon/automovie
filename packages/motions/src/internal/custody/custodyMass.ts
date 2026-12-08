import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
} from "@automovie/interface";

import { MASS } from "./MASS";

/**
 * A prop's mass in kilograms: what its model declares, else the caller's
 * fallback, else 0.09 kg (a cup of tea).
 */
export function custodyMass(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IMass,
): number {
  return context.prop(props.prop).prop.body?.mass ?? props.fallback ?? MASS;
}
