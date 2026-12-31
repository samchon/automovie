import type {
  IAutoMovieEnvironmentSight,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
import { declareTiers } from "../../internal/templates/declareTiers";

export namespace AutoMovieEnvironmentTiers {
  export interface IProps {
    readonly id: string;
    readonly cells: AutoMovieEnvironmentSpace.ICells;
    readonly rise: number;
    readonly run: number;
    readonly stage: IAutoMoviePartPlacement;
    readonly sights: readonly IAutoMovieEnvironmentSight[];
  }

  /** Raise each row behind its predecessor and request the stated views of the stage. */
  export function compose(props: IProps): IAutoMoviePartSpace {
    return declareTiers(props);
  }
}
