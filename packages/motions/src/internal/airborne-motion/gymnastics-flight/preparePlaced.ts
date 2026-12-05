import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolveCenterOfMass, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { prepareCentre as gymnasticsFlightPrepareCentre } from "./prepareCentre";

/**
 * A posture moved so its centre of mass is at a point.
 * Parameter body: The body.
 * Parameter model: Its mass model.
 * Parameter posture: A posture written by joints.
 * Parameter at: Where its centre goes, world metres.
 * Returns: The posture with its root moved.
 */
export function preparePlaced(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
): (
  posture: IAutoMovieMotionHumanPosture,
  at: IAutoMovieVector3,
) => IAutoMovieMotionHumanPosture {
  const centre: ReturnType<typeof gymnasticsFlightPrepareCentre> = gymnasticsFlightPrepareCentre(body, model);
  return (
    posture: IAutoMovieMotionHumanPosture,
    at: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture => ({
    ...posture,
    root: AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineVector3.subtract(at, centre(posture)),
    ),
  });
}
