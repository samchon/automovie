import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { TENNIS_NET_PITCH } from "../racquet-geometry/TENNIS_NET_PITCH";
import { TENNIS_NET_TAPE } from "../racquet-geometry/TENNIS_NET_TAPE";
import { TENNIS_NET_TWINE } from "../racquet-geometry/TENNIS_NET_TWINE";

/**
 * A tennis net's own sizes where the author states none, metres.
 *
 * ITF Rule 1 gives the limits the model takes: the cord at most 0.8 cm, the
 * centre strap at most 5 cm wide and the post at most 2.5 cm above the cord. The
 * undrawn panel's thickness is authored.
 */
export const TENNIS_NET_BUILD: Readonly<AutoMovieArchetypeTennisNet.IBuild> = {
  cord: 0.008,
  strap: 0.05,
  above: 0.025,
  tape: TENNIS_NET_TAPE,
  pitch: TENNIS_NET_PITCH,
  twine: TENNIS_NET_TWINE,
  panel: 0.005,
};
