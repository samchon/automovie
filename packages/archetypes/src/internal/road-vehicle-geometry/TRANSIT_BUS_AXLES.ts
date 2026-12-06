import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { ITransitBusAxles } from "./ITransitBusAxles";

/** Axle stations on the 283.75-inch wheelbase. */
export const TRANSIT_BUS_AXLES: Readonly<ITransitBusAxles> = {
  front: 3.5,
  rear: 3.5 - 283.75 * AutoMovieArchetypeUnits.INCH,
};
