import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * A flintlock's lock time, from the lock's firing to the pan's flash:
 * Pletcher, Flintlock Timing, Muzzle Blasts (January 1990), 80 trials of two
 * locks fired electrically and timed to a photocell at the pan, 0.0312 to
 * 0.0536 s (the article's chart, reprinted at
 * https://www.blackpowdermag.com/flintlock-timing-muzzleblast-january-1990/):
 * an experimenter's report, not peer-reviewed, and the main charge's ignition
 * after the flash is a separate interval.
 */
export const FIREARM_FLINTLOCK_TIME: IAutoMovieArchetypeBand =
  AutoMovieArchetypeBand.of(
    "s",
    0.0312,
    0.0536,
    "Pletcher, Flintlock Timing, Muzzle Blasts (January 1990): 0.0312 to 0.0536 s over 80 electrically fired trials from the lock's firing to the pan's flash (https://www.blackpowdermag.com/flintlock-timing-muzzleblast-january-1990/); an experimenter's report in a hobby journal, not peer-reviewed, and the main charge's ignition after the flash is not included (searched: Fuller, SPIE 4948, closed; records-firearms-locktime.md)",
    true,
  );
