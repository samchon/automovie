import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { ISteppingFootStep as IStep } from "./ISteppingFootStep";
import { WALK_LEG_ROCKER } from "./WALK_LEG_ROCKER";
import { prepareRangeSteppingFootHip as prepareHip } from "./prepareRangeSteppingFootHip";
import { prepareRangeSteppingFootStep as prepareStep } from "./prepareRangeSteppingFootStep";
import { prepareWalkLegHeelRise } from "./prepareWalkLegHeelRise";

/**
 * The pitch the stepping foot's heel rises to under its hip on a posture
 * (`walkLeg.heelRise`, a search): what a trajectory solved at knots keeps, so a
 * read passes it to `rangeSteppingFoot` and searches nothing.
 * Parameter body: The body.
 * Parameter side: The stepping foot.
 * Returns: The pitch, degrees, negative toes down, by the posture whose leg
 * goal is the stepping foot and the ankle's dorsal limit, degrees, an unloaded
 * foot's when absent.
 */
export function prepareRangeSteppingFootPitch(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture, dorsal?: number) => number {
  const step: (posture: IAutoMovieMotionHumanPosture) => IStep = prepareStep(
    body,
    side,
  );
  const rise: ReturnType<typeof prepareWalkLegHeelRise> =
    prepareWalkLegHeelRise(body, side);
  const hip: ReturnType<typeof prepareHip> = prepareHip(body, side);
  return (posture, dorsal) => {
    const { direction, forefoot }: IStep = step(posture);
    return rise(
      forefoot,
      direction.heading,
      WALK_LEG_ROCKER,
      dorsal,
    )(hip(posture), direction.pitch);
  };
}
