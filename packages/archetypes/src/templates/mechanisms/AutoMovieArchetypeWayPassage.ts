import type { IAutoMovieEnvironmentWay } from "@automovie/interface";

import { declareWayPassage } from "../../internal/templates/way-passage/declareWayPassage";

/** Fixed internal traversal declarations between two place anchors. */
export namespace AutoMovieArchetypeWayPassage {
  /** One fixed traversal way between two place anchors. */
  export interface IWay extends Omit<IAutoMovieEnvironmentWay, "id"> {
    readonly id: string;
  }

  /** Declare the way over a traversal assembly, with its points, direction rule and gating joints. */
  export function way(input: IWay): IAutoMovieEnvironmentWay {
    return declareWayPassage(input);
  }
}
