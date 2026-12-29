export { BUILDING_FLOOR as FLOOR } from "./BUILDING_FLOOR";
export { LIFT_FINISHES as LIFT } from "./LIFT_FINISHES";
export { RIDE_PLATFORM as PLATFORM } from "./RIDE_PLATFORM";
export { RIDE_RAIL as RAIL } from "../primitives/RIDE_RAIL";
export { ROOM_CLEARANCES as CLEARANCES } from "./ROOM_CLEARANCES";

/**
 * Rise for each metre of the ground beside a graded area at the steepest cut
 * (J106.1) and fill (J107.6), "one unit vertical in two units horizontal",
 * that the International Building Code 2024, Appendix J, takes without a
 * geotechnical report
 * (https://up.codes/viewer/utah/ibc-2024/chapter/J/grading).
 */
export const GRADED_SLOPE: number = 0.5;
