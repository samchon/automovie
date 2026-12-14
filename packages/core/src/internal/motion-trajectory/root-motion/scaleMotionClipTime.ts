import type {
  AutoMovieEasing,
  IAutoMovieExpression,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
} from "@automovie/interface";

/** Scale key times and gait metadata on the same seconds clock. */
export function scaleMotionClipTime(
  clip: IAutoMovieMotion,
  k: number,
): IAutoMovieMotion {
  return {
    ...clip,
    duration: clip.duration * k,
    keyframes: clip.keyframes.map(
      (
        kf: IAutoMovieKeyframe,
      ): {
        time: number;
        pose: IAutoMoviePose;
        expression: IAutoMovieExpression | null;
        easing: AutoMovieEasing;
        bezier: [number, number, number, number] | null;
      } => ({ ...kf, time: kf.time * k }),
    ),
    ...(clip.gaitCycle === null || clip.gaitCycle === undefined
      ? {}
      : {
          gaitCycle: {
            period: clip.gaitCycle.period * k,
            phaseAt: clip.gaitCycle.phaseAt * k,
          },
        }),
  };
}
