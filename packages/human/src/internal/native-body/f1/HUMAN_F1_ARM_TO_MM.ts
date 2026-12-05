import { HUMAN_F1_ARM_END_MM } from "../../arm/f1-arm-end/HUMAN_F1_ARM_END_MM";

/**
 * Where the arm's face ends, mm along its path, and the hand's family
 * (`AutoMovieHumanF1Hand`, from 448) takes over across `WRIST`. The arm
 * family's one knuckle turn (half 10) drew the hand's back as two
 * flat-bottomed valleys and creased the palm; the hand's own turn (half 22)
 * is fitted from 448, past the forearm's last level that a single section
 * turn still follows, and the arm stops 3 mm before it so that the band
 * starts on the arm's own surface, not on a ring the hand's fit also claims.
 */
export const HUMAN_F1_ARM_TO_MM: number = HUMAN_F1_ARM_END_MM;
