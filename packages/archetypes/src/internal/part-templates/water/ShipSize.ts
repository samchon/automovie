import type { AutoMovieArchetypeScenicShip as ScenicShip } from "../../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import type { PartMeasure } from "../mechanism/PartMeasure";

/** Every size of a ship, each stated, published, following from others or a named dimension. */
export type ShipSize = Readonly<Record<ScenicShip.Dimension, PartMeasure>>;
