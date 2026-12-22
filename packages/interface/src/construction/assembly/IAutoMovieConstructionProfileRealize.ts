import type { IAutoMovieConstructionProfile } from "./IAutoMovieConstructionProfile";

/** The profile leaf that the construction walk realizes from its source. */
export namespace IAutoMovieConstructionProfileRealize {
  /**
   * A construction leaf that selects a profile source registered for this
   * invocation. Its declaration must match that source's definition. If
   * preparation or appending fails, realization restores the prior body and
   * records a profile source diagnostic.
   */
  export interface INode extends IAutoMovieConstructionProfile {
    /** Discriminant of a profile leaf. */
    type: "profile";
  }
}
