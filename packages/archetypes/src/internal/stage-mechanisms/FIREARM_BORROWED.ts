import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { FIREARM_M1903 } from "./FIREARM_M1903";
import { FIREARM_AR15 } from "./FIREARM_AR15";

/**
 * The band a firearm whose own lock time was not found borrows: from the
 * M1903's to the AR-15's.
 */
export const FIREARM_BORROWED: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.of(
  "s",
  FIREARM_M1903,
  FIREARM_AR15,
  "borrowed from the M1903's read 5.7 ms (Garand, US Patent 1,780,521) to an AR-15's standard hammer's 10 ms (Geissele's instruction sheet), because no measured lock time of this firearm was found (searched: journals, DTIC and Picatinny reports, Beretta's PX4 paper, Hatcher's Notebook, the SAAMI glossary; records-firearms-locktime.md)",
  true,
);
