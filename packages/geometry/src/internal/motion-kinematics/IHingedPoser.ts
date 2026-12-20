import { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
/**
 * The poser of a bend branch: the chain's pose at a swivel, degrees.
 */
export type IHingedPoser = (
  swivel: number,
) => AutoMovieGeometryHingedArmSwivel.IPoseResult;
