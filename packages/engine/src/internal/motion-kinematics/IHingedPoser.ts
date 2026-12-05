import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";

/**
 * The poser of a bend branch: the chain's pose at a swivel, degrees.
 */
export type IHingedPoser = (
  swivel: number,
) => AutoMovieEngineHingedArmSwivel.IPoseResult;
