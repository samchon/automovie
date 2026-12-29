import type {
  IAutoMovieMotionSpatialPath,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
import { declareSpine } from "../../internal/templates/declareSpine";

export namespace AutoMovieEnvironmentSpine {
  export interface IProps {
    readonly id: string;
    readonly cells: AutoMovieEnvironmentSpace.ICells;
    readonly course: IAutoMovieMotionSpatialPath;
    readonly spacing: number;
  }

  /** Hang keyed cells along a path at the stated arc length spacing in metres. */
  export function compose(props: IProps): IAutoMoviePartSpace {
    return declareSpine(props);
  }
}
