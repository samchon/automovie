import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/**
 * The hull's other construction estimates, which no plan read gives (searched
 * for #3497 with `THWART` and `RAIL`) and which the picture shows; `floor`
 * and `seats` also size the surface people stand on and the seats they sit
 * on, so those are provisional:
 *
 * - `bottom`: the bottom board's share of the beam and of the length, and its
 *   thickness in metres.
 * - `floor`: the floorboards' share of the beam and of the length, and their
 *   thickness in metres, laid on the bottom board.
 * - `post`: the stem's and a canoe's sternpost's square section, metres.
 * - `plank`, `transom`: the side panels' and the transom's thickness, metres.
 * - `seat`: a thwart board's thickness, metres.
 * - `ledge`: the bow's and the stern's step along the boat, metres, centred
 *   half of it inside the end.
 * - `seats`: each seat's width as a share of the beam where it stands: a
 *   rowboat's rowing and forward thwarts, a canoe's bow and stern seats, and
 *   a launch's thwarts.
 */
export const BOAT_RECIPE_ESTIMATES: Readonly<AutoMovieArchetypeBoat.IEstimates> = {
  bottom: { beam: 0.6, length: 0.85, thickness: 0.03 },
  floor: { beam: 0.5, length: 0.6, thickness: 0.02 },
  post: 0.04,
  plank: 0.025,
  transom: 0.03,
  seat: 0.03,
  ledge: 0.1,
  seats: {
    rowing: 0.95,
    forward: 0.8,
    canoeBow: 0.6,
    canoeStern: 0.7,
    launch: 0.9,
  },
};
