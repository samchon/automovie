import { AutoMovieCoreHingedArmSwivel } from "../../kinematics/inverse/AutoMovieCoreHingedArmSwivel";

/**
 * The poser of a bend branch: the chain's pose at a swivel, degrees.
 */
export type IHingedPoser = (
  swivel: number,
) => AutoMovieCoreHingedArmSwivel.IPoseResult;
