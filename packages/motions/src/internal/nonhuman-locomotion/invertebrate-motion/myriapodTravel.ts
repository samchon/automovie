import { AutoMovieEngineMotionChain, AutoMovieEngineMotionCycle } from "@automovie/engine";
import type { AutoMovieMotionInvertebrate } from "../../../legged/AutoMovieMotionInvertebrate";
import { prepareStride } from "./prepareStride";

/**
 * Stage a centipede or millipede following its head along a path.
 *
 * Give one gait pair for each leg-bearing centipede segment and list each
 * millipede segment's pairs in order, including both pairs where the segment
 * carries four legs. Use unique effector IDs across the body. `stride.lag`
 * delays each pair ahead of the one behind by that fraction of a stride,
 * modulo a full turn. To cue the wave toward the tail, use a lag above 0.5
 * and below 1. The hindmost pair's nominal left touchdown defines phase 0.
 * `stride.opposition` delays the right side relative to the left and
 * defaults to 0.5 turns.
 * The gait and head progression are authored independently on the same
 * film clock. Footfalls are timing cues for a separate leg rig.
 *
 * `body.at(t)` places segment leading points in the world, with +Z along
 * each segment's chord toward the front. Give `head(t)` as a pure reader of
 * distance along the path in metres. On open paths it must stay between
 * the occupied span and the path length at every sample. Closed paths
 * wrap. The stride holds outside its window. The body keeps following the
 * supplied head reader.
 *
 * @param props The segments, prepared world path, head reader and stride.
 * @returns Both readers, or a refusal for the first invalid chain or gait
 *   input. The refusal's axis and correction come from its kernel.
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
