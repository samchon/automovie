
import { read as humanBallPlayRead } from "./human-ball-play/read";
import { opening as humanBallPlayOpening } from "./human-ball-play/opening";
import { crossing as humanBallPlayCrossing } from "./human-ball-play/crossing";

/**
 * Read one ball's play from a placed performance and test it against the gates
 * a sport credits (a hoop, a goal mouth, a cup).
 *
 * `read` joins the ball's hand grips into possessions and merges them with its
 * engine flights, so the same prop's custody and travel are one film-ordered
 * log. `crossing` scans the displayed ball, the frame every consumer renders,
 * for the first passage through a gate toward its credited side.
 */
export const HumanBallPlay = {
  read: humanBallPlayRead,
  opening: humanBallPlayOpening,
  crossing: humanBallPlayCrossing,
};
