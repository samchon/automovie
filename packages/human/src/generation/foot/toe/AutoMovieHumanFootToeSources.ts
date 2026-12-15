import type {
  IAutoMovieHumanFootPart,
  IAutoMovieHumanFootToeSources,
  IAutoMovieHumanSiteControls,
} from "@automovie/interface";

import { humanFootToeSourcesCreate } from "../../../internal/digit/foot-toe-sources/humanFootToeSourcesCreate";
import { humanFootToeSourcesNames } from "../../../internal/digit/foot-toe-sources/humanFootToeSourcesNames";

/**
 * Toe inputs from the shared foot scalar/section/frame owner, before any
 * complete parent part exists.
 */
export namespace AutoMovieHumanFootToeSources {
  /**
   * Enumerate the actual toe production names without preparing any geometry.
   */
  export function names(side: "left" | "right"): readonly string[] {
    return humanFootToeSourcesNames(side);
  }

  /**
   * Generate skin attachments from the identical actual foot input, without a
   * second placement or support solve.
   */
  export function create(
    foot: IAutoMovieHumanFootPart.IInput,
    controls: IAutoMovieHumanSiteControls.IOutput,
  ): IAutoMovieHumanFootToeSources.ICandidate[] {
    return humanFootToeSourcesCreate(foot, controls);
  }
}
