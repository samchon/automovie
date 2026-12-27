import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IRelationMeasure } from "./IRelationMeasure";

/** The same surface separation for a swept rig and for a relative pose of its two links. */
export interface ICoverMeasure extends IRelationMeasure {
  /** Greatest distance from the chosen side, metres, with the upper link in the lower one. */
  readonly miss: (relative: IAutoMovieRigidTransform) => number;
}
