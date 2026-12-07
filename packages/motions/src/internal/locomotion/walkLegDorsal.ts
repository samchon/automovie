import { AutoMovieEngineAnkleDorsiflexion } from "@automovie/engine";

/**
 * The ankle's dorsal limit of a foot by its contact state, degrees: a foot
 * that bears any share of the body's weight the weight-bearing limit (39,
 * Konor, Morton, Eckerson and Grindstaff 2012, Int J Sports Phys Ther
 * 7(3):279, the weight-bearing lunge), one that bears none the passive one
 * (20, the AAOS norm), both from `AutoMovieEngineAnkleDorsiflexion`. The limit is binary,
 * as the take's range audit reads it by the contact window: the studies
 * measure the two conditions, and no study relates the limit to a partial
 * load, so none is interpolated between them.
 * Parameter share: The share of the body's weight the foot bears, 0 to 1.
 * Returns: Degrees.
 */
export function walkLegDorsal(share: number): number {
  return share > 0
    ? AutoMovieEngineAnkleDorsiflexion.loaded
    : AutoMovieEngineAnkleDorsiflexion.unloaded;
}
