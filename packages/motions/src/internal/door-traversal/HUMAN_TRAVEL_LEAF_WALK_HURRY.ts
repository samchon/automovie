import { WALK_FROUDE } from "../../compose/locomotion/WALK_FROUDE";
import { HUMAN_TRAVEL_LEAF_WALK_RUN } from "./HUMAN_TRAVEL_LEAF_WALK_RUN";

/*
 * The most the handle may hurry the normal walk, a multiple of its own
 * cadence: the walking gait's cadence at the walk-to-run transition (`RUN`)
 * over its normal pace's, since `walk.walking`'s cadence grows as the fourth
 * root of the Froude number; the footprints are the walk's own, so only the
 * cadence can rise. A slower gait's is its own (`gaitFor`).
 */
export const HUMAN_TRAVEL_LEAF_WALK_HURRY: number = (HUMAN_TRAVEL_LEAF_WALK_RUN / WALK_FROUDE.normal) ** 0.25;
