import type {
  IAutoMovieEnvironmentBuilding,
} from "@automovie/interface";

import { declareBuilding } from "../internal/primitives/declareBuilding";

export namespace AutoMovieEnvironmentBuilding {
  /**
   * Storeys in ascending order. A storey may be open above, and each wall
   * may have its own outline and lean. Each roof must be convex and have
   * no holes. On an L-shaped house use a roof over each rectangular wing.
   */
  export type IProps = Omit<IAutoMovieEnvironmentBuilding, "type">;

  /** Enclose the rooms of each storey with the specified walls, floors and roofs. */
  export function building(props: IProps): IAutoMovieEnvironmentBuilding {
    return declareBuilding(props);
  }
}
