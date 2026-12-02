import type { IAutoMovieCameraClearanceSampleTimes } from "@automovie/interface";
import { IAutoMovieMotion, IAutoMovieShot } from "@automovie/interface";
import { actorLoopIsClosed } from "./actorLoopIsClosed";
import { addSequenceBoundaries } from "./addSequenceBoundaries";
import { assertClipBoundable } from "./assertClipBoundable";
import { clipSequence } from "./clipSequence";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";

/**
 * Build the clearance sample clock of one shot: a function from a take's
 * camera motion to the strictly increasing shot-local seconds at which that
 * take must be inspected.
 *
 * The clock is the endpoint-inclusive fixed clock of `sampleRate` over
 * `duration`, refined by every key time of every actor motion, object clip
 * and the take's camera clip that falls strictly inside the shot, repeated
 * per cycle for a looping sequence. Each interval stays within one key
 * segment. Under admitted motion inputs, linear, step and named
 * non-overshooting easing keep translation and scale within their endpoint
 * ranges; quaternion rotation follows an arc instead of that chord and needs
 * the evaluator's separate rotation bound. This clock refuses `cubicBezier`
 * actor easing, `cubicspline` clip tracks and an open loop seam on a channel
 * the bound reads. It does not certify the evaluator's normalized-lerp or
 * changing-scale limits.
 *
 * The actor/object part is computed once and each take adds its camera
 * boundaries. Unboundable motion/clip interpolation or seams throw Error at
 * the corresponding call; a loop cycle count must also be a non-negative safe
 * integer so incrementing its enumeration index can progress. This
 * representability gate is not a workload budget, and representable
 * populations can still exhaust host resources.
 */
export function cameraClearanceSampleTimes(
  props: IAutoMovieCameraClearanceSampleTimes.IProps,
): (cameraMotion: IAutoMovieShot["cameraMotion"]) => number[] {
  for (const motion of Object.values(props.motions)) {
    if (
      motion.keyframes.some(
        (keyframe: IAutoMovieMotion["keyframes"][number]): boolean =>
          keyframe.easing === "cubicBezier",
      )
    )
      throw new Error(
        `camera clearance cannot conservatively bound actor motion "${motion.id}" with cubicBezier easing; use linear, step, or named non-overshooting easing`,
      );
    if (!actorLoopIsClosed(motion))
      throw new Error(
        `camera clearance cannot conservatively bound actor motion "${motion.id}" across an open loop seam; close its root translation and clearance radius`,
      );
  }
  for (const clip of props.objectMotions)
    assertClipBoundable(clip, false, "its node translation and scale channels");
  // An unbounded rate or duration would never finish sampling, so it stays refused.
  if (props.sampleRate <= 0 || props.sampleRate === Infinity)
    throw new Error("$input.sampleRate must be greater than zero and bounded");
  if (props.duration < 0 || props.duration === Infinity)
    throw new Error("$input.duration must be non-negative and bounded");

  const shared: number[] = AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
    0,
    props.duration,
    props.sampleRate,
  );
  for (const motion of Object.values(props.motions))
    addSequenceBoundaries(shared, props.duration, {
      duration: motion.duration,
      loop: motion.loop,
      times: motion.keyframes.map(
        (keyframe: IAutoMovieMotion["keyframes"][number]): number =>
          keyframe.time,
      ),
    });
  for (const clip of props.objectMotions)
    addSequenceBoundaries(shared, props.duration, clipSequence(clip));
  return (cameraMotion: IAutoMovieShot["cameraMotion"]): number[] => {
    const result: number[] = [...shared];
    if (cameraMotion !== null) {
      assertClipBoundable(cameraMotion, true, "its camera transform channels");
      addSequenceBoundaries(result, props.duration, clipSequence(cameraMotion));
    }
    return result
      .sort((left: number, right: number): number => left - right)
      .filter(
        (time: number, index: number, sorted: number[]): boolean =>
          index === 0 || time !== sorted[index - 1],
      );
  };
}
