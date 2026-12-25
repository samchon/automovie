import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { standAtOrigin } from "../staging-opening/standAtOrigin";
import { cutPieces } from "./cutPieces";

/**
 * Let the roots of bodies stand for a time in which nobody knows yet where they go.
 *
 * Each stands where it was last, and its joints move as they were laid. So what follows it can be
 * drawn before it.
 *
 * @param laid One entry for each body over its whole time.
 * @param pose Where the bodies were last. One that is missing there stands at the origin.
 */
export function standLate(
  staging: IAutoMovieResolvedStaging,
  bodies: readonly number[],
  interval: IAutoMovieMotionInterval,
  laid: readonly IAutoMovieResolvedPieces[],
  pose: IAutoMovieResolvedPose,
): readonly IAutoMovieResolvedPieces[] {
  return bodies.map((body): IAutoMovieResolvedPieces => {
    const { root, values }: IAutoMovieResolvedPose.IBody = pose.bodies.find((
      one,
    ) => one.body === body) ?? standAtOrigin(staging, body);
    const { position, rotation } = root;
    const own: IAutoMovieResolvedPieces | undefined = laid.find(
      (one) => one.body === body && one.interval.start <= interval.start && interval.end <= one.interval.end,
    );
    return {
      ...(own === undefined ? { body, coordinates: Array.from(values, () => null), still: values } : cutPieces(own, interval)),
      interval,
      holder: -1,
      place: standCurve("place", [position.x, position.y, position.z], interval),
      attitude: standCurve(
        "attitude",
        [rotation.x, rotation.y, rotation.z, rotation.w],
        interval,
      ),
    };
  });
}
