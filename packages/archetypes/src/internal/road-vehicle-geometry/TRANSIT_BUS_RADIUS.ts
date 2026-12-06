import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { TRANSIT_BUS_TYRE_WIDTH } from "./TRANSIT_BUS_TYRE_WIDTH";

/** Nominal unloaded tyre radius, from rim diameter and sidewall height. */
export const TRANSIT_BUS_RADIUS: number =
  11.25 * AutoMovieArchetypeUnits.INCH + TRANSIT_BUS_TYRE_WIDTH * 0.7;
