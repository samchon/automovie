import { AutoMovieGeometryHingedArmSwivel } from "../../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
const HINGED_SWIVEL_SWEEP_STEP = AutoMovieGeometryHingedArmSwivel.STEP;

/*
 * The steps of a turn.
 */
export const COUNT: number = Math.ceil(360 / HINGED_SWIVEL_SWEEP_STEP);
