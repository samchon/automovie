/**
 * Opaque simulation resume handle kept beside a loose part's stored states.
 *
 * Only the simulation format identified by `format` interprets `data`. Callers
 * that continue from a sample hand the record back unchanged.
 */
export interface IAutoMovieStagedLooseMemory<Format extends string = string> {
  /** Identifier and version of the simulation state layout stored in `data`. */
  readonly format: Format;

  /**
   * Opaque state payload owned by `format`. Callers never inspect or mutate
   * its elements directly.
   */
  readonly data: Float64Array;
}
