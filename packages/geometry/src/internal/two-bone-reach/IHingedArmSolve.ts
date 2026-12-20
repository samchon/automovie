import type { AutoMovieGeometryKinematicsTypes } from "../../kinematics/forward/AutoMovieGeometryKinematicsTypes";
import type { IAutoMovieHingedArticulation } from "@automovie/interface";

/*
 * A prepared two-bone solve at one target.
 */
export type IHingedArmSolve = <Branch = undefined>(
  props: AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsHingedArmArticulationProps<Branch>,
) => IAutoMovieHingedArticulation | null;
