import type { AutoMovieHumanF1Bind } from "../../../generation/f1/AutoMovieHumanF1Bind";
import { HUMAN_F1_BIND_ANKLE } from "./HUMAN_F1_BIND_ANKLE";
import { HUMAN_F1_BIND_HIP } from "./HUMAN_F1_BIND_HIP";
import { HUMAN_F1_BIND_SHOULDER } from "./HUMAN_F1_BIND_SHOULDER";
import { HUMAN_F1_BIND_THUMB } from "./HUMAN_F1_BIND_THUMB";

/**
 * The joints the neutral binds, child before parent, the legs before the arms
 * come down beside them. The toes are built on their reference mounts and
 * stay there: the reference stands with the toes on the floor, which is the
 * standing neutral's contact, and binding their straightening sheared the
 * plantar webs between neighbours.
 */
export const HUMAN_F1_BIND_NEUTRAL: readonly AutoMovieHumanF1Bind.IJoint[] = [
  HUMAN_F1_BIND_ANKLE,
  HUMAN_F1_BIND_HIP,
  HUMAN_F1_BIND_THUMB,
  HUMAN_F1_BIND_SHOULDER,
];
