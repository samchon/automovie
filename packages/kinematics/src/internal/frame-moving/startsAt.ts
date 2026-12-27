import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { IPasses } from "../leg-solving/IPasses";
import { placeStarts } from "./placeStarts";

/**
 * Give the bodies that begin at a second as they are stated to start.
 *
 * One that starts in a frame of a body from before stands where that one has come to, which no
 * start tells. It is not in the answer.
 *
 * @param seconds The second of each moment.
 */
export function startsAt(
  props: {
    readonly passes: Pick<IPasses, "sweepTree" | "placeFrames" | "startsOf">;
    readonly staging: IAutoMovieResolvedStaging;
  },
  seconds: Float64Array,
  second: number,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPose.IBody[]> {
  const { bodies } = props.staging;
  const begins = (body: number): boolean => bodies[body]!.start !== null &&
    seconds[bodies[body]!.from] === second;
  if (!bodies.some((_, body) => begins(body)))
    return { success: true, value: [] };
  const placed: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts(
    props,
  );
  if (!placed.success) return placed;
  // A shared ancestor need only be decided once, even when two arms of a frame name it.
  const standing = new Uint8Array(bodies.length);
  const stands = (body: number): boolean => {
    if (!standing[body]) {
      standing[body] = 1;
      if (begins(body) && bodiesOfFrame(bodies[body]!.start!.in).every(stands))
        standing[body] = 2;
    }
    return standing[body] === 2;
  };
  return {
    ...placed,
    value: placed.value.bodies.filter(({ body }) => stands(body)),
  };
}
