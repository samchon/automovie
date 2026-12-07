import type { IEquineSaddleTrick } from "./IEquineSaddleTrick";

/**
 * A trick saddle's fittings, metres: the horn's height over the pommel, a
 * side strap's drop below the seat and the hippodrome strap's height over it;
 * estimates, no source read gives them.
 */
export const EQUINE_SADDLE_TRICK: Readonly<IEquineSaddleTrick> = {
  horn: 0.12,
  strap: 0.25,
  hippodrome: 0.03,
};
