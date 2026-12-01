import type { IAutoMovieLoftSectionBoundary } from "./IAutoMovieLoftSectionBoundary";
import type { IAutoMovieLoftSectionSource } from "./IAutoMovieLoftSectionSource";

/** The `kind: "mixed"` variant of `ISpan`. */
export interface IAutoMovieLoftSectionConnectSpanMixed {
  /**
   * Blend a complete native extension and a complete basis extension with a
   * quintic station weight.
   */
  kind: "mixed";

  /** Inclusive lower physical station in millimetres. */
  from: number;

  /**
   * Inclusive upper physical station in millimetres, strictly greater than
   * from with a finite difference.
   */
  to: number;

  /**
   * Native scalar bridge on the same bounds, matching its actual native
   * endpoint and a declared constant extension at the other end.
   */
  native: IAutoMovieLoftSectionBoundary.IBridge;

  /**
   * End where native weight is one: bottom means from, top means to. The
   * opposite weight is zero, and first/second physical-station weight
   * derivatives vanish at both ends.
   */
  nativeEnd: "bottom" | "top";

  /**
   * Bound endpoint at the opposite end, required by the reader to have
   * field.kind = basis. Its complete coefficient jets define a quadratic
   * station extension before blending; changing the layer requires rebinding
   * this record.
   */
  basis: IAutoMovieLoftSectionSource.IEndpoint;
}
