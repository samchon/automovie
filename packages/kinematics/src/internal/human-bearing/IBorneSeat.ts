import type {
  IAutoMovieMotionHumanBearing as Bearing,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPosedBody } from "./IPosedBody";

/** One bearer under a borne body, by the key that it carries the body with. */
export interface IBorneSeat {
  readonly key: Bearing.ICoupleKey;
  readonly bearer: IPosedBody;
}

/** Companion types of {@link IBorneSeat}. */
export namespace IBorneSeat {
  /** Where the seats put the borne body. */
  export interface IPlace {
    readonly root: IPosedBody["root"];
    /** Where each bearer takes its part of the weight, in the order of the seats. */
    readonly points: readonly IAutoMovieVector3[];
    /** The middle of the heels that drag along the floor, null for a body that is borne whole. */
    readonly heels: IAutoMovieVector3 | null;
  }
}
