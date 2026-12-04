import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanShoulderJoint } from "../../../../generation/AutoMovieHumanShoulderJoint";

export function glenohumeral(
  shoulder: Readonly< AutoMovieVector3Tuple>,
  neck: Readonly< AutoMovieVector3Tuple>,
  scale: number,
): AutoMovieVector3Tuple {
  return AutoMovieHumanShoulderJoint.of(shoulder, neck, scale).centre;
}
