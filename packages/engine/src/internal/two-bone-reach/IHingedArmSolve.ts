import type { IAutoMovieHingedArticulation } from "@automovie/interface";

import type { AutoMovieEngineKinematicsTypes } from "../../kinematics/AutoMovieEngineKinematicsTypes";

/*
 * A prepared two-bone solve at one target.
 */
export type IHingedArmSolve = <Branch = undefined>(
  props: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationProps<Branch>,
) => IAutoMovieHingedArticulation | null;
