import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import type { Context as AquaticPostureContext } from "../aquatic-posture/Context";
import type { IHull as IAquaticCrewHull } from "./IHull";

/**
 * Entered body-relative displacement expressed in the hull frame.
 */
export function prepareDirection(
  context: AquaticPostureContext,
  hull: IAquaticCrewHull,
): (displacement: IAutoMovieVector3) => IAutoMovieVector3 {
  const heading: IAutoMovieQuaternion = humanPostureHeading(
    context.entry.posture,
  );
  return (displacement: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieCoreQuaternion.rotateVector(
      hull.inverse,
      AutoMovieCoreQuaternion.rotateVector(heading, displacement),
    );
}
