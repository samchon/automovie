import type { AutoMovieArchetypeScenicShip } from "../../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import type { PartMeasure } from "../mechanism/PartMeasure";

/**
 * Every size of a ship, each a named dimension or the number that a table holds, with how far its
 * oars hang under level at rest and lift from there.
 */
export type ShipSize = Readonly<
  Record<AutoMovieArchetypeScenicShip.Dimension | "oarRest" | "oarLift", PartMeasure>
>;
