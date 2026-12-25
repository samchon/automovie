import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { kindsOf } from "../authored-measures/kindsOf";

/** Kind choices in historical sequence. */
export const SCENIC_SHIP_KINDS: readonly AutoMovieArchetypeScenicShip.Kind[] = kindsOf<AutoMovieArchetypeScenicShip.Kind>(
  {
    oared: true,
    squareSail: true,
    wheelhouse: true,
  },
);
