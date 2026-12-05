import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";

/**
 * The search of one fixed set of options.
 */
export type IHingedSearch = ReturnType<
  typeof AutoMovieEngineKinematics.prepareHingedArmArticulation
>;
