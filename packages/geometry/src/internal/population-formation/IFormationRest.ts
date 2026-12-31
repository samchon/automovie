import type {
  IAutoMovieFormationReform,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { preparePopulationTerrain } from "../population-runtime/preparePopulationTerrain";
import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";

/** A prepared rest reader can also supply the unraised position for a joint height and lean query. */
export interface IFormationRest {
  (slot: number, reform?: IAutoMovieFormationReform | null): IAutoMovieVector3;
  readonly standing?: (population: IAutoMoviePopulationPlacement) => {
    readonly layouts: IPopulationPreparedLayouts;
    readonly position: (slot: number) => IAutoMovieVector3;
    readonly terrain: ReturnType<typeof preparePopulationTerrain>;
    /** Keep the normal of a resting slot for the member readers that lean from it. */
    readonly hold: (slot: number, normal: IAutoMovieVector3 | null) => void;
  } | undefined;
}
