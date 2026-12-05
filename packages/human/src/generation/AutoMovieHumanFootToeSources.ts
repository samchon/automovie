import type {
  IAutoMovieHumanFootPart,
  IAutoMovieHumanFootToeSources,
  IAutoMovieHumanSiteControls,
} from "@automovie/interface";

import { humanFootToeSourcesCreate } from "../internal/digit/foot-toe-sources/humanFootToeSourcesCreate";
import { humanFootToeSourcesNames } from "../internal/digit/foot-toe-sources/humanFootToeSourcesNames";

/**
 * Toe inputs from the shared foot scalar/section/frame owner, before any
 * complete parent part exists.
 */
export namespace AutoMovieHumanFootToeSources {
  /**
   * Enumerate the actual toe production names without preparing any geometry.
   *
   * @evidence contracts/common.md#principled-implementation The same FootPlaces.TOES row inventory drives both these names and the attachment producer that consumes them.
   * @evidence contracts/common.md#clear-and-simple-design One naming owner serves production and lazy viewer selection metadata.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts No viewer-only count, parallel name table, source preparation or missing-part success is introduced.
   * @evidence contracts/common.md#meaningful-documentation States that these are production identifiers and enumeration performs no geometry work.
   * @evidence contracts/performance.md#efficient-algorithms One O(n) pass over the retained toe rows creates n names, with n currently five.
   * @evidence contracts/performance.md#reuse-equivalent-work Each attachment definition reads this name list once; metadata needs no geometric definition to recover identifiers.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns the finite string array; no global cache or source context is retained.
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
