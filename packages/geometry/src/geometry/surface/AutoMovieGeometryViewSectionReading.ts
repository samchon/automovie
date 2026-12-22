import type {
  IAutoMovieViewConic,
  IAutoMovieViewSectionField,
} from "@automovie/interface";

import * as implementation from "../../internal/conic/engineViewSectionReading";

/** Internal validation and fixed-clock reading of the existing section data. */
export namespace AutoMovieGeometryViewSectionReading {
  /**
   * Check explicit source data against its copied numeric geometry. Null
   * certifies this metadata check, not pole regularity or derivative accuracy.
   */
  export function validate(
    prepared: IAutoMovieViewSectionField.IPrepared,
  ): string | null {
    return implementation.validate(prepared);
  }

  /**
   * Evaluate one descriptor after this preparation's metadata validation.
   * Public Field validates now; Native holds the same unexposed copied
   * records.
   */
  export function evaluate(
    prepared: IAutoMovieViewSectionField.IPrepared,
    ray: IAutoMovieViewConic.IRay,
  ): IAutoMovieViewSectionField.IRead {
    return implementation.evaluate(prepared, ray);
  }
}
