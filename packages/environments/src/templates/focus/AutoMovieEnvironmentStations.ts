import type { IAutoMoviePartSpace } from "@automovie/interface";

import { declareFocusSpace } from "../../internal/templates/declareFocusSpace";
import type { AutoMovieEnvironmentFocus } from "./AutoMovieEnvironmentFocus";

export namespace AutoMovieEnvironmentStations {
  export interface IProps extends AutoMovieEnvironmentFocus.IProps {
    readonly id: string;
    readonly host?: IAutoMoviePartSpace.Layout;
    /** Offsets and clearance in the local frame of each station. */
    readonly sites: Omit<IAutoMoviePartSpace.IStation, "id" | "anchor" | "focus">;
  }

  /** Name the approach, use and exit of each keyed station in a reusable space. */
  export function around(props: IProps): IAutoMoviePartSpace {
    return declareFocusSpace(props);
  }
}
