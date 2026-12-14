import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { MASS } from "./MASS";

/**
 * A prop's mass in kilograms: what its model declares, else the caller's
 * fallback, else 0.09 kg (a cup of tea).
 */
export function custodyMass(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IMass,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const bound: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    props.prop,
  );
  if (!bound.success) return bound;
  return {
    ...bound,
    value: bound.value.prop.body?.mass ?? props.fallback ?? MASS,
  };
}
