import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootToeSpan,
} from "@automovie/interface";

import { humanLimbFrameUnit } from "../../kinematics/limb-frame/humanLimbFrameUnit";

/**
 * Dorsal and lateral unit axes of the toe in the left foot frame.
 *
 * Both the nail and the section use the transverse plane normal to the
 * measured line. Positive Y points away from the sole before reflection.
 */
export function humanFootToeAxes(
  t: IAutoMovieHumanFootToeSpan.IToe,
): [AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
  const lateral: AutoMovieVector3Tuple = humanLimbFrameUnit(
    AutoMovieGeometrySolidVector.sub(
      t.lateral,
      AutoMovieGeometrySolidVector.scale(
        t.tangent,
        AutoMovieGeometrySolidVector.dot(t.lateral, t.tangent),
      ),
    ),
  );
  const dorsal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    t.tangent,
    lateral,
  );
  const up: AutoMovieVector3Tuple = dorsal[1] >= 0
    ? dorsal
    : AutoMovieGeometrySolidVector.scale(dorsal, -1);
  if (!(AutoMovieGeometrySolidVector.norm(up) > 0))
    throw new Error("Toe needs a lateral axis independent of its tangent");
  const across: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    up,
    t.tangent,
  );
  const side: AutoMovieVector3Tuple =
    AutoMovieGeometrySolidVector.dot(across, lateral) >= 0
      ? across
      : AutoMovieGeometrySolidVector.scale(across, -1);
  return [up, side];
}
