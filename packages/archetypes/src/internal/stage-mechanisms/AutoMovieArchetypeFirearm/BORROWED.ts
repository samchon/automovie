import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";

import { M1903 } from "./M1903";
import { AR15 } from "./AR15";

/**
 * The band a firearm whose own lock time was not found borrows: from the
 * M1903's to the AR-15's.
 */
export const BORROWED: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.of(
  "s",
  M1903,
  AR15,
  "borrowed from the M1903's read 5.7 ms (Garand, US Patent 1,780,521) to an AR-15's standard hammer's 10 ms (Geissele's instruction sheet), because no measured lock time of this firearm was found (searched: journals, DTIC and Picatinny reports, Beretta's PX4 paper, Hatcher's Notebook, the SAAMI glossary; records-firearms-locktime.md)",
  true,
);
