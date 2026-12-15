import type { IAutoMovieHingedArticulation } from "@automovie/interface";

import type { AutoMovieCoreKinematicsTypes } from "../../kinematics/forward/AutoMovieCoreKinematicsTypes";

/*
 * A prepared two-bone solve at one target.
 */
export type IHingedArmSolve = <Branch = undefined>(
  props: AutoMovieCoreKinematicsTypes.IAutoMovieCoreKinematicsHingedArmArticulationProps<Branch>,
) => IAutoMovieHingedArticulation | null;
