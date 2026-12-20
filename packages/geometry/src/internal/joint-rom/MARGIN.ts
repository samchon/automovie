import { AutoMovieGeometryJointRomOperations } from "../../operations/AutoMovieGeometryJointRomOperations";
const ROM_TOLERANCE = AutoMovieGeometryJointRomOperations.ROM_TOLERANCE;

/*
 * How far past a bound, in sine, cosine or projected units, a reading must lie
 * to be refused: the joints' tolerance (`AutoMovieGeometryRomTolerance`) in radians,
 * past the rounding of every step and, for a box, the decomposition's gimbal band.
 */
export const MARGIN: number = (ROM_TOLERANCE * Math.PI) / 180;
