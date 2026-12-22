import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/**
 * Authored construction sizes of the hulls.
 *
 * - `bottom`: the bottom board's thickness, metres.
 * - `middle`: the share of the length, centred amidships, over which the sides
 *   run parallel at the full beam.
 * - `floor`: the floorboards' share of the beam and of the length, and their
 *   thickness in metres, laid on the bottom board.
 * - `post`: the stem's and a canoe's sternpost's square section, metres.
 * - `plank`, `transom`: the side panels' and the transom's thickness, metres.
 * - `seat`: a thwart board's thickness, metres.
 * - `ledge`: the bow's and the stern's step along the boat, metres, centred
 *   half of it inside the end.
 */
export const BOAT_RECIPE_ESTIMATES: Readonly<AutoMovieArchetypeBoat.IEstimates> = {
  bottom: 0.03,
  middle: 0.25,
  floor: { beam: 0.5, length: 0.6, thickness: 0.02 },
  post: 0.04,
  plank: 0.025,
  transom: 0.03,
  seat: 0.03,
  ledge: 0.1,
};
