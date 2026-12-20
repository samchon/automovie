import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { normalizeHumanDirection } from "../../kinematics/direction/normalizeHumanDirection";
import { HUMAN_FACE_PRIORS_PUBLISHED } from "../face-priors/HUMAN_FACE_PRIORS_PUBLISHED";
import type { IHumanFaceMuzzle } from "./IHumanFaceMuzzle";
import { humanFaceCentresAlong } from "./humanFaceCentresAlong";
import { humanFaceCentresFromZX } from "./humanFaceCentresFromZX";

/**
 * Construct the transverse oral muzzle line and frame anchored at the anterior
 * incisor surface `lipMarginTissueMm` behind stomion along `forward`.
 *
 * Basis: `Derived` frame geometry with injectable `lipMarginTissueMm`
 * (`Source` default: Hona & Stephan 2024 pooled incisor-to-vermilion soft
 * tissue mean, 12.75 mm).
 */
export function humanFaceCentresMuzzle(
  stomion: AutoMovieVector3Tuple,
  cheilion: AutoMovieVector3Tuple,
  forward: AutoMovieVector3Tuple,
  lateral: AutoMovieVector3Tuple,
  lipMarginTissueMm: number = HUMAN_FACE_PRIORS_PUBLISHED.lipMarginTissueMm,
): IHumanFaceMuzzle {
  if (lipMarginTissueMm < 0)
    throw new Error("muzzle centre requires non-negative lipMarginTissueMm");
  const X: AutoMovieVector3Tuple = normalizeHumanDirection(forward);
  const frame: IAutoMovieHumanSegmentFrame = humanFaceCentresFromZX(
    humanFaceCentresAlong(stomion, X, -lipMarginTissueMm),
    humanFaceCentresAlong(
      lateral,
      X,
      -AutoMovieGeometrySolidVector.dot(lateral, X),
    ),
    X,
  );
  return {
    frame,
    half: AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(cheilion, stomion),
      frame.axes[2],
    ),
  };
}
