import { HUMAN_F1_FACE_PRIORS_GLOBE_AXIAL_MM } from "../../native-body/f1-face-priors/HUMAN_F1_FACE_PRIORS_GLOBE_AXIAL_MM";
import { HUMAN_F1_FACE_PRIORS_UPPER_LID_MM } from "../../native-body/f1-face-priors/HUMAN_F1_FACE_PRIORS_UPPER_LID_MM";

/** The radius of the lid's outer face about the globe's centre, mm: the globe's radius plus the lid's thickness, published where the person's are absent. */
export function humanF1EyeLawRadius(globe: number = HUMAN_F1_FACE_PRIORS_GLOBE_AXIAL_MM / 2, lid: number = HUMAN_F1_FACE_PRIORS_UPPER_LID_MM): number {
  return globe + lid;
}
