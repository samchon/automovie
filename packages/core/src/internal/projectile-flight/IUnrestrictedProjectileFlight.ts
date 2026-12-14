import type { IAutoMovieProjectileFlight } from "@automovie/interface";

import type { IProjectileDragSearch } from "./IProjectileDragSearch";
import { projectileDragSearchStart } from "./projectileDragSearchStart";

export interface IUnrestrictedProjectileFlight extends IAutoMovieProjectileFlight {
  [projectileDragSearchStart](through: number): IProjectileDragSearch;
}
