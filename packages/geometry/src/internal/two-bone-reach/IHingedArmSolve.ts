import type { IAutoMovieHingedArticulation } from "@automovie/interface";

import type { AutoMovieGeometryKinematicsTypes } from "../../kinematics/forward/AutoMovieGeometryKinematicsTypes";

/*
 * A prepared two-bone solve at one target.
 */
export type IHingedArmSolve = <Branch = undefined>(
  props: AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsHingedArmArticulationProps<Branch>,
) => IAutoMovieHingedArticulation | null;
