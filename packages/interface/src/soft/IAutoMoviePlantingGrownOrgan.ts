import type { IAutoMovieMesh } from "../model/IAutoMovieMesh";
import type { IAutoMoviePlantingOrganPlace } from "./IAutoMoviePlantingOrganPlace";

/** All that a grown plant bears of one organ. */
export interface IAutoMoviePlantingGrownOrgan {
  /** Id of the organ in the recipe. */
  id: string;

  /** The recipe's mesh; absent where it leaves the organ to the stock blade. */
  mesh?: IAutoMovieMesh;

  /** Every place it stands at, in the order of the branches that bear it. */
  places: IAutoMoviePlantingOrganPlace[];
}
