import type {
  IAutoMovieHumanArmWalk,
  IAutoMovieHumanHandParent,
  IAutoMovieHumanSourceDefinition,
} from "@automovie/interface";

import * as implementation from "../internal/hand/humanHandParent";

/** Common hand-region scalar/frame controls and the explicit legacy part adapter. */
export namespace AutoMovieHumanHandParent {
  /** Prepare the final normalized parent once; failed originals never become substitutes. */
  export function prepare(
    definition: IAutoMovieHumanSourceDefinition,
  ): IAutoMovieHumanHandParent.IOutput {
    return implementation.prepare(definition);
  }

  /**
   * Read the common original scalar/frame definition directly, before an arm
   * part, tree view or raw result exists. The minimal identity/frame record
   * contains no completed neighbouring part or independently fitted section.
   */
  export function fromControls(
    prepared: IAutoMovieHumanArmWalk.IPrepared,
  ): IAutoMovieHumanHandParent.IOutput {
    return implementation.fromControls(prepared);
  }
}
