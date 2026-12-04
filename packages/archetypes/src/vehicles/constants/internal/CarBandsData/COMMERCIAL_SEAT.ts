import { AutoMovieArchetypeBand } from "../../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../../core/IAutoMovieArchetypeBand";

import { J1100 } from "./J1100";

/*
 * The seat height of the light commercial classes, read with the passenger-car
 * band.
 */
export const COMMERCIAL_SEAT: IAutoMovieArchetypeBand =
  AutoMovieArchetypeBand.metres(
    0.127,
    0.405,
    `${J1100}: class A seat height H30, 127 to 405 mm, applied to a light commercial vehicle until the standard's class B values are read`,
    true,
  );
