import type {
  IAutoMovieEnvironmentSpaceLink,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { declareNetwork } from "../../internal/templates/declareNetwork";

export namespace AutoMovieEnvironmentNetwork {
  export interface IProps {
    readonly id: string;
    readonly nodes: readonly IAutoMoviePartSpace.IChild[];
    readonly links: readonly IAutoMovieEnvironmentSpaceLink[];
  }

  /** Connect the ports of child places without choosing a route. */
  export function compose(props: IProps): IAutoMoviePartSpace {
    return declareNetwork(props);
  }
}
