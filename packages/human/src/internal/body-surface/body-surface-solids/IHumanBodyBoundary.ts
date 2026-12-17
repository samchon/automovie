import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftChain,
  IAutoMovieSolidBody,
} from "@automovie/interface";

import type { HumanBodyBoundaryRequest } from "./HumanBodyBoundaryRequest";

/**
 * Ordered samples including repeated demands. Each position is detached.
 * Source rows and face-local charts stay with the immutable publication.
 */
export interface IHumanBodyBoundary {
  readonly points: readonly {
    /**
     * Raw supplier point in the publication.
     *
     * @type int64
     * @minimum 0
     */
    readonly index: number;
    readonly chain: IAutoMovieLoftChain;
    readonly source: IAutoMovieSolidBody.IPublishedPoint;
    /** Figure position in mm evaluated from the published owner's chart. */
    readonly position: AutoMovieVector3Tuple;
  }[];
  readonly cycles: readonly Extract<HumanBodyBoundaryRequest, { type: "cycle" }>[];
}
