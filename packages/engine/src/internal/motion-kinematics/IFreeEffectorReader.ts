import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";

import type { IFreeEffector } from "./IFreeEffector";

/**
 * The end joint's free angles at a swivel's pose.
 */
export type IFreeEffectorReader = (
  posed: AutoMovieEngineHingedArmSwivel.IPoseResult,
) => IFreeEffector;
