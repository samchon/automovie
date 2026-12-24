import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { TRANSIT_BUS_FLOOR } from "./TRANSIT_BUS_FLOOR";

const { INCH }: typeof AutoMovieArchetypeUnits = AutoMovieArchetypeUnits;
const TYRE = 0.305;
// The 22.5 in rim's radius and the 70-series sidewall over the tyre's width.
const RADIUS: number = 11.25 * INCH + 0.7 * TYRE;

/**
 * The bus's measures, metres, authored where no reference below states them.
 *
 * - `half`, `end`: half the 102 in body width and half the 40 ft 2 in body.
 * - `bumper`: what each bumper adds toward the 41 ft envelope.
 * - `ceiling`, `roof`: the 95 in headroom over the floor, level from end to end,
 *   and the height over the diesel model's air conditioner.
 * - `front`, `rear`: the axles' stations, 283.75 in apart.
 * - `tyre`, `radius`: the 305/70R22.5 tyre's width and its radius from the rim
 *   and the sidewall.
 * - `arch`, `archTop`: the wheel cutout either side of each axle and its top. The
 *   front one leaves the steered tyre its corner's circle.
 * - `well`: the floor's cutout at each axle, in from the body's side. The front
 *   one leaves the tyre its turn to the lock.
 * - `wall`, `skirt`, `endWall`: the side wall's thickness and lower edge, and the
 *   thickness of the two ends.
 * - `deck`: the floor's depth.
 * - `doorHeight`, `leaf`: the doorway's height and half its width.
 * - `seat`: a seat's height over the floor, its width with the gap to the next,
 *   its depth and its back's height.
 * - `pole`: a stanchion's diameter.
 * - `mass`: the curb mass, 27,750 lb, kilograms.
 *
 * @reference New Flyer, Xcelsior brochure, 2020, 40-foot model,
 *   https://www.newflyer.com/site-content/uploads/2020/01/NF_Xcelsior_2020-web.pdf:
 *   the envelope, the headroom, the wheelbase, the tyre and the curb weight.
 * @reference U.S. Access Board, 36 CFR 1192.29(b),
 *   https://www.access-board.gov/ada/vehicles/subpart-b/: a handrail 1 1/4 to
 *   1 1/2 in across, whose middle `pole` takes.
 */
export const TRANSIT_BUS = {
  half: 51 * INCH,
  end: 241 * INCH,
  bumper: 5 * INCH,
  floor: TRANSIT_BUS_FLOOR,
  ceiling: TRANSIT_BUS_FLOOR + 95 * INCH,
  roof: 126 * INCH,
  front: 3.5,
  rear: 3.5 - 283.75 * INCH,
  tyre: TYRE,
  radius: RADIUS,
  arch: { front: RADIUS + 0.1, rear: RADIUS + 0.055 },
  archTop: 2 * RADIUS + 0.055,
  well: { front: TYRE + 0.42, rear: TYRE + 0.2 },
  wall: 0.075,
  endWall: 0.07,
  skirt: 0.18,
  deck: 0.16,
  doorHeight: 2.06,
  leaf: 0.45,
  seat: { height: 0.46, width: 0.41, depth: 0.43, back: 0.46 },
  pole: 1.375 * INCH,
  mass: 27_750 * AutoMovieArchetypeUnits.POUND,
} as const;
