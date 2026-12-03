import type { IAutoMovieConstructionProfile } from "./IAutoMovieConstructionProfile";

/** The `type: "profile"` variant of `IAutoMovieConstructionNode`. */
export interface IAutoMovieConstructionNodeProfile extends IAutoMovieConstructionProfile {
  /**
   * Original profile functions resolve from this invocation by the family
   * name.
   */
  type: "profile";
}
