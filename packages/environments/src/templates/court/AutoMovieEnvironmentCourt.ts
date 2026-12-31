import type {
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
import { declareCourt } from "../../internal/templates/declareCourt";

export namespace AutoMovieEnvironmentCourt {
  export interface IProps {
    readonly id: string;
    readonly cells: AutoMovieEnvironmentSpace.ICells;
    readonly radius: number;
    readonly middle: IAutoMoviePartSpace.IChildFramed | IAutoMoviePartSpace.IChildPlaced;
  }

  /** Surround the central place with a closed ring of cells at the stated radius in metres. */
  export function compose(props: IProps): IAutoMoviePartSpace {
    return declareCourt(props);
  }
}
