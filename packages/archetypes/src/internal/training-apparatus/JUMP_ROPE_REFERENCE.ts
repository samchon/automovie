import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * How thick the cable and a handle are where the author states neither, metres.
 *
 * @reference Rogue SR-1 bearing speed ropes,
 *   https://www.roguecanada.ca/rogue-bearing-speed-rope,
 *   https://www.roguefitness.com/ca/sr-1s-short-handle-bearing-speed-rope-color-series
 *   and https://www.rogueeurope.eu/rogue-sr-1-l-long-handle-speed-rope-eu?locale=en: a
 *   coated 3/32 in cable, handles tapering to a 7/8 in grip.
 */
export const JUMP_ROPE_REFERENCE: Readonly<Record<"cord" | "gripDiameter", number>> = {
  cord: (3 / 32) * AutoMovieArchetypeUnits.INCH,
  gripDiameter: (7 / 8) * AutoMovieArchetypeUnits.INCH,
};
