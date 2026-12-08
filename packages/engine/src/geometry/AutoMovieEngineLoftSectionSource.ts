import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionSource,
  IAutoMovieLoftSectionSourceFamily,
  IAutoMovieLoftViewSource,
} from "@automovie/interface";

import * as implementation from "../internal/loft/engineLoftSectionSource";

/** Explicit original scalar ownership and numeric binding snapshots. */
export namespace AutoMovieEngineLoftSectionSource {
  /**
   * Bind original scalar ownership after ordinary/frame coefficient
   * preparation.
   */
  export function retain(
    chain: IAutoMovieLoftChain,
    data: IAutoMovieLoftViewSource.ISource,
  ): IAutoMovieLoftChain {
    return implementation.retain(chain, data);
  }

  /**
   * Validate retained original ownership at the two rows of one station
   * bracket.
   */
  export function validate(
    chain: IAutoMovieLoftChain,
    lo: number,
    hi: number,
  ): IAutoMovieLoftSectionSource.ISource | null {
    return implementation.validate(chain, lo, hi);
  }

  /** Read a changed endpoint's explicit family or its genuine absence. */
  export function endpoint(
    layer: IAutoMovieLoftChain.ILayer,
    expectedWidth?: number,
  ): IAutoMovieLoftSectionSource.IEndpoint | null {
    return implementation.endpoint(layer, expectedWidth);
  }

  /** Attach actual oriented endpoint data to a newly transformed layer. */
  export function bind(
    layer: IAutoMovieLoftChain.ILayer,
    field: IAutoMovieLoftSectionSourceFamily,
  ): IAutoMovieLoftSectionSource.IEndpoint {
    return implementation.bind(layer, field);
  }

  /**
   * Presence/recorded availability of native physical2 at retained layer
   * boundaries.
   */
  export function regular(chain: IAutoMovieLoftChain): boolean {
    return implementation.regular(chain);
  }
}
