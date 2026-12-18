import type { IAutoMovieMotionRowing } from "@automovie/interface";

import { ROWING_SCULLS } from "./ROWING_SCULLS";

/**
 * The stroke of a fixed-seat rowboat. Every value is provisional, since no
 * source read gives one for a fixed seat.
 *
 * - The arc, the slips and the rhythm are the sliding-seat sculls'. Searched for
 *   #3497 without a figure: fixed-seat oar angles at the catch and the finish
 *   for trainera, llaut, gig and dghajsa crews; Agius et al. 2023, The
 *   Kinematics of Fixed-Seat Rowing (Bioengineering 10(7):774) and the 2025
 *   static-seat ergometer study (PMC12289236), which measure the body's angles
 *   and not the oar's; Angus's fixed-seat rowing geometry (Small Craft Advisor,
 *   6 February 2023), which gives the rig and not the arc.
 * - The boat covers 3 m a stroke. The source to read is a measured distance per
 *   stroke, or one boat's speed and stroke rate measured together. Searched
 *   without a figure: skiffs, gigs and whalers; Cornish pilot gig stroke rate
 *   and speed; Whitehall strokes a minute and knots (only guesses and
 *   marketing); Navy whaleboat and cutter pulling drill; USNI Proceedings June
 *   1890, Navy Boats, which gives no speed under oars.
 * - The blade recovers 0.1 m above the water. The source to read is a fixed-seat
 *   rowing biomechanics study; the studies above state none.
 */
export const ROWING_FIXED_SEAT: IAutoMovieMotionRowing = {
  ...ROWING_SCULLS,
  stroke: 3,
  clearance: 0.1,
};
