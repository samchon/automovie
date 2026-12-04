import type { ITrick } from "./ITrick";

/**
 * A trick saddle's fittings, metres: the horn's height over the pommel, a
 * side strap's drop below the seat and the hippodrome strap's height over it;
 * estimates, no source read gives them.
 */
export const TRICK: Readonly<ITrick> = {
  horn: 0.12,
  strap: 0.25,
  hippodrome: 0.03,
};
