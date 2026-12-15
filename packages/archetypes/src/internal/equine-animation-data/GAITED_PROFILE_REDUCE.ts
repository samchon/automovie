import { AutoMovieArchetypeEquineGait } from "../../animals/equine/AutoMovieArchetypeEquineGait";
import { GAITED_COHORT_HEIGHT } from "./GAITED_COHORT_HEIGHT";

/**
 * The reduction of the gaited cohort's clocks to the table's reference height.
 */
export const GAITED_PROFILE_REDUCE: number = Math.sqrt(
  GAITED_COHORT_HEIGHT / AutoMovieArchetypeEquineGait.REFERENCE,
);
