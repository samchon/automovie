import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";

/**
 * How thick the cable and a handle are where the author states neither, metres.
 *
 * @reference [Rogue SR-1 Bearing Speed Rope](https://www.roguecanada.ca/rogue-bearing-speed-rope):
 *   coated 3/32 in cable and handles tapering to a 7/8 in grip.
 * @reference [Rogue SR-1S Short Handle Speed Rope](https://www.roguefitness.com/ca/sr-1s-short-handle-bearing-speed-rope-color-series):
 *   short-handle cable and grip specification.
 * @reference [Rogue SR-1L Long Handle Speed Rope](https://www.rogueeurope.eu/rogue-sr-1-l-long-handle-speed-rope-eu?locale=en):
 *   long-handle cable and grip specification.
 */
export const JUMP_ROPE_REFERENCE: Readonly<Record<"cord" | "gripDiameter", number>> = {
  cord: (3 / 32) * AutoMovieArchetypeUnits.INCH,
  gripDiameter: (7 / 8) * AutoMovieArchetypeUnits.INCH,
};
