import type { AutoMovieHumanF1EyeLaw } from "../../../generation/AutoMovieHumanF1EyeLaw";
import { HUMAN_F1_EYE_LAW_MEDIAL_CANTHUS_DROP_MM } from "./HUMAN_F1_EYE_LAW_MEDIAL_CANTHUS_DROP_MM";

/** The two canthi in the level frame, the medial first. */
export function humanF1EyeLawCanthi(eye: AutoMovieHumanF1EyeLaw.IEye): [AutoMovieHumanF1EyeLaw.P2, AutoMovieHumanF1EyeLaw.P2] {
  const tilt: number = (eye.tilt * Math.PI) / 180;
  const half: number = (eye.length * Math.cos(tilt)) / 2;
  return [
    [-half, -HUMAN_F1_EYE_LAW_MEDIAL_CANTHUS_DROP_MM],
    [
      half,
      -HUMAN_F1_EYE_LAW_MEDIAL_CANTHUS_DROP_MM + eye.length * Math.sin(tilt),
    ],
  ];
}
