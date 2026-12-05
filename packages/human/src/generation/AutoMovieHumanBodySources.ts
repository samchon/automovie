import type { IAutoMovieHumanBodySources } from "@automovie/interface";

import { humanBodySourcesCreate } from "../internal/body-anatomy/body-sources/humanBodySourcesCreate";

/** Direct common anatomical definitions and explicit original-family requests, before tree assembly or raw geometry. */
export namespace AutoMovieHumanBodySources {
  /**
   * Resolve source invocation inputs and expose explicit common/original requests.
   * The same local boundary is prepared only when an actual consumer needs it. No source/property/metadata getter constructs
   * a head, trunk tree or raw chain.
   *
   * @evidence contracts/common.md#principled-implementation Anatomical inputs produce shared neck scalar/section/frame2 before either part; body bones use only their actual common attachment datum, and requested factories consume these same original definitions.
   * @evidence contracts/common.md#clear-and-simple-design Keeps common definition, head originals, trunk constraints, body anatomy, selected original factories and explicit raw requests at distinct calls.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Neither HeadLane.prepare nor lower/lowerSource runs to obtain the boundary. No fake head, empty completed skeleton, alternate coordinate, fitted endpoint or hidden Point0 inverse replaces a dependency.
   * @evidence contracts/common.md#meaningful-documentation Local native supports and world frame2 are separate; null intervals are unrequested, body bones are a subset, and raw is an explicit method rather than an observable getter.
   * @evidence contracts/performance.md#efficient-algorithms Performs required common scalar constraints once at explicit demand; a requested family owns its actual remaining arithmetic and no unrequested head/body sibling or raw geometry is generated.
   * @evidence contracts/performance.md#reuse-equivalent-work Call-owned closures retain identical actual head, solution, body anatomy and raw results; full production completes this same source context.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Retains only this invocation's generating definitions and explicitly requested sources; no global cache, watcher, renderer or process is introduced.
   */
  export function create(
    input: IAutoMovieHumanBodySources.IInput,
  ): IAutoMovieHumanBodySources.IOriginal {
    return humanBodySourcesCreate(input);
  }
}
