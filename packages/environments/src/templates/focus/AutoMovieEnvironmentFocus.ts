import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentRelationOutline,
  IAutoMovieEnvironmentRoomSpace,
} from "@automovie/interface";

import type { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
import { declareFocus } from "../../internal/templates/declareFocus";

export namespace AutoMovieEnvironmentFocus {
  export interface IStations extends Omit<AutoMovieEnvironmentFixture.IProps, "relation"> {
    /** Gap from the compiled outline to each station origin, in metres. */
    readonly relation: Omit<IAutoMovieEnvironmentRelationOutline, "type" | "of" | "facing">;
  }

  export interface IProps {
    readonly room: IAutoMovieEnvironmentRoomSpace;
    readonly focus: AutoMovieEnvironmentFixture.IProps;
    readonly stations: IStations;
  }

  /** Stand keyed stations around a supplied focus, facing its outline. */
  export function compose(props: IProps): IAutoMovieEnvironmentFurnishing {
    return declareFocus(props);
  }
}
