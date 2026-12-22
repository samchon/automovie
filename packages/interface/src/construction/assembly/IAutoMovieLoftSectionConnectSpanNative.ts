import type { IAutoMovieLoftSectionBoundary } from "./IAutoMovieLoftSectionBoundary";

/** The `kind: "native"` variant of `ISpan`. */
export interface IAutoMovieLoftSectionConnectSpanNative {
  /** Use a complete native scalar bridge throughout the interval. */
  kind: "native";

  /**
   * Admitted native extent/shoulder law; its two endpoint stations own the
   * inclusive physical-mm bounds.
   */
  law: IAutoMovieLoftSectionBoundary.IBridge;
}
