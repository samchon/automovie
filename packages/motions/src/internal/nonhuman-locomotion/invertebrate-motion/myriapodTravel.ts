import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionCycle,
} from "@automovie/engine";

import type { AutoMovieMotionInvertebrate } from "../../../legged/AutoMovieMotionInvertebrate";
import { prepareStride } from "./prepareStride";

/**
 * Stage a centipede or millipede following its head along a path.
 *
 * @throws {Error} If frequency is nonpositive or end does not follow start.
 *   Body reads throw `RangeError` for inadmissible head distance, coincident
 *   chord endpoints or a nonfinite twist.
 * @see {@link AutoMovieEngineMotionChain.alongCurve} for span and twist.
 * @see {@link AutoMovieEngineMotionCycle.metachronal} for gait admission.
 * @see {@link https://doi.org/10.1242/jeb.244688 | Diaz et al. on direct and retrograde centipede stepping}
 */
export function myriapodTravel(props: AutoMovieMotionInvertebrate.IMyriapodTravel): AutoMovieMotionInvertebrate.IMyriapodResult {
  const body: ReturnType<typeof AutoMovieEngineMotionChain.alongCurve> =
    AutoMovieEngineMotionChain.alongCurve({
      links: props.segments,
      path: props.path,
      head: props.head,
      twist: props.twist,
    });
  if (!body.success) return body;
  const stride: AutoMovieMotionInvertebrate.IStrideResult = prepareStride(props.stride, {
    ...props.stride,
    pairs: props.segments.flatMap(
      ({ pairs }: AutoMovieMotionInvertebrate.ISegment): readonly AutoMovieEngineMotionCycle.IMetachronalPair[] =>
        pairs,
    ),
  });
  if (!stride.success) return stride;
  return { success: true, value: { body: body.value, stride: stride.value } };
}
