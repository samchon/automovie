import { HUMAN_HAND_POSTURE_FINGERS } from "../../../internal/hand/hand-posture/HUMAN_HAND_POSTURE_FINGERS";
import { HUMAN_HAND_POSTURE_THUMB } from "../../../internal/hand/hand-posture/HUMAN_HAND_POSTURE_THUMB";

/**
 * The bind's relaxed hand: a pose convention, not a shape and not a clinical
 * zero. The straightened neutral, not this posture, is the measuring pose; the
 * posture only says where the bind's bones lie so the skin is lofted on them.
 * It is shared by every body and read from NVIDIA SOMA-X's template rig, whose
 * skin weights the bind carries.
 */
export namespace AutoMovieHumanHandPosture {
  /** The fingers, index to little, in degrees. */
  export const FINGERS = HUMAN_HAND_POSTURE_FINGERS;

  /** The thumb's base and its bones' directions. */
  export const THUMB = HUMAN_HAND_POSTURE_THUMB;
}
