import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { AutoMovieHumanF1FaceCentres } from "../../../generation/AutoMovieHumanF1FaceCentres";
import { normalizeHumanDirection } from "../../kinematics/direction/normalizeHumanDirection";
import { HUMAN_F1_FACE_PRIORS_LIP_MARGIN_TISSUE_MM } from "../f1-face-priors/HUMAN_F1_FACE_PRIORS_LIP_MARGIN_TISSUE_MM";
import { humanF1FaceCentresAlong } from "./humanF1FaceCentresAlong";
import { humanF1FaceCentresFromZX } from "./humanF1FaceCentresFromZX";

/**
 * The mouth's line: through the incisors' front, which stands the lips' margin tissue (`LIP_MARGIN_TISSUE_MM`) behind stomion along
 * the forward direction, parallel to the lateral direction; it reaches each side to cheilion's station, where the lips' family closes.
 * A groove of a section layout cannot end between two stations (it may only narrow to a remainder), so the lips' line, which ends at
 * the mouth's corner, must end with its family: carried on to the modiolus, 14.4 mm farther, its remainder would be drawn across the
 * cheek.
 */
export function humanF1FaceCentresMuzzle(stomion: AutoMovieVector3Tuple, cheilion: AutoMovieVector3Tuple, forward: AutoMovieVector3Tuple, lateral: AutoMovieVector3Tuple): AutoMovieHumanF1FaceCentres.IMuzzle {
  const X: AutoMovieVector3Tuple = normalizeHumanDirection(forward);
  const frame: IAutoMovieHumanSegmentFrame = humanF1FaceCentresFromZX(
    humanF1FaceCentresAlong(
      stomion,
      X,
      -HUMAN_F1_FACE_PRIORS_LIP_MARGIN_TISSUE_MM,
    ),
    humanF1FaceCentresAlong(
      lateral,
      X,
      -AutoMovieEngineSolidVector.dot(lateral, X),
    ),
    X,
  );
  return {
    frame,
    half: AutoMovieEngineSolidVector.dot(
      AutoMovieEngineSolidVector.sub(cheilion, stomion),
      frame.axes[2],
    ),
  };
}
