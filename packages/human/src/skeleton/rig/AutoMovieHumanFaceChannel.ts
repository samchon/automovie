import type { HUMAN_FACE_BASE_NAMES } from "../../internal/face-channels/HUMAN_FACE_BASE_NAMES";
import type { HUMAN_FACE_STAND_INS } from "../../internal/face-channels/HUMAN_FACE_STAND_INS";

/**
 * A channel of a person's face: the 52 of face capture and the acting muscles that these do
 * not separate.
 *
 * Every channel is a weight in `[0, 1]` and rests at 0. The rig of a person states each
 * under this name.
 */
export type AutoMovieHumanFaceChannel =
  | (typeof HUMAN_FACE_BASE_NAMES)[number]
  | keyof typeof HUMAN_FACE_STAND_INS;
