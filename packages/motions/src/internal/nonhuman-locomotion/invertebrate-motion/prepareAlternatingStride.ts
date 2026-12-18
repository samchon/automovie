import type { AutoMovieMotionInvertebrate } from "../../../primitives/legged/invertebrate/AutoMovieMotionInvertebrate";
import type { IStrideResult } from "./IStrideResult";
import { prepareStride } from "./prepareStride";

/** Use the same half-stride handoff for tripod and tetrapod groups. */
export function prepareAlternatingStride(
  props:
    | AutoMovieMotionInvertebrate.ITripod
    | AutoMovieMotionInvertebrate.ITetrapod,
): IStrideResult {
  return prepareStride(props, {
    pairs: props.pairs,
    duty: 0.5,
    lag: 0.5,
    opposition: 0.5,
  });
}
