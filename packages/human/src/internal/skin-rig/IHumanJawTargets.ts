import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

/** Final facial and articulatory targets in their original family order. */
export interface IHumanJawTargets {
  /** Direct expressions in the order of the input, with their completed normal fans. */
  face: IAutoMovieMeshMorphTarget[];
  /** The opening corrective followed by jaw excursions and speech. */
  articulation: IAutoMovieMeshMorphTarget[];
}
