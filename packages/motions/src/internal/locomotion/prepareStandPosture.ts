import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStandStance } from "../../internal/foot-support/prepareStandStance";

/*
 * The standing posture of a body at a floor point and heading, the state
 * every performer starts from.
 * Parameter body: The body.
 * Returns: The posture at the floor point under the body, world metres, and the
 * heading, degrees.
 */
export function prepareStandPosture(
  body: IAutoMovieMotionHumanBody,
): (at: IAutoMovieVector3, yaw: number) => IAutoMovieMotionHumanPosture {
  const stance: ReturnType<typeof prepareStandStance> =
    prepareStandStance(body);
  const { relaxed }: IAutoMovieMotionHumanBody = body;
  return (at, yaw) => stance(at, yaw, relaxed);
}
