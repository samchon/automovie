import type {
  IAutoMovieCompilerFilm,
  IAutoMoviePictureExposure,
} from "@automovie/interface";

/**
 * Compare the figures of a subject at one second with the declared limits. A
 * second without a picture, a subject without a pixel and a check without a
 * limit decide nothing.
 *
 * @param second The second on the clock of the inspected interval.
 */
export function judgeExposure(
  { target, exposure }: Pick<IAutoMovieCompilerFilm.ICheck, "target" | "exposure">,
  second: number,
): Pick<IAutoMovieCompilerFilm.ISample, "result" | "exposure"> {
  const measured: IAutoMoviePictureExposure | undefined = exposure?.frames
    .find((frame): boolean => Math.abs(frame.second - second) <= SAME_SECOND)
    ?.subjects.find(({ subject }): boolean => subject === target);
  if (!exposure || !measured) return { result: "undecided" };
  const { luminance, clipped, crushed }: IAutoMoviePictureExposure.ILimits = exposure.limits;
  if (luminance === undefined && clipped === undefined && crushed === undefined)
    return { result: "undecided", exposure: measured };
  const passed: boolean =
    (luminance === undefined ||
      (measured.luminance >= luminance[0] &&
      measured.luminance <= luminance[1])) &&
    (clipped === undefined || measured.clipped <= clipped) &&
    (crushed === undefined || measured.crushed <= crushed);
  return { result: passed ? "passed" : "violated", exposure: measured };
}

/** Far below a frame, far above the rounding of a second. */
const SAME_SECOND: number = 1e-6;
