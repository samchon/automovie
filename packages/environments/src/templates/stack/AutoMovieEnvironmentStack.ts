import type {
  IAutoMovieEnvironmentSpaceLink,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
import { declareStack } from "../../internal/templates/declareStack";

export namespace AutoMovieEnvironmentStack {
  export interface IProps {
    readonly id: string;
    readonly cells: AutoMovieEnvironmentSpace.ICells;
    readonly height: number;
    readonly links: readonly IAutoMovieEnvironmentSpaceLink[];
  }

  /** Repeat levels at a vertical pitch in metres and publish the links between them. */
  export function compose(props: IProps): IAutoMoviePartSpace {
    return declareStack(props);
  }
}
