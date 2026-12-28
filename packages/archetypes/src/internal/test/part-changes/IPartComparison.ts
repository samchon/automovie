import type { IPartProducts } from "./IPartProducts";

/** Differences of two things by product. A product without a difference has an empty list. */
export type IPartComparison = Readonly<
  Record<keyof IPartProducts, readonly IPartComparison.IDifference[]>
>;

export namespace IPartComparison {
  /** One value that differs. An absent side is `undefined`. */
  export interface IDifference {
    /** Where the value stands in its product, or the product where all of it differs. */
    readonly at: string;
    readonly expected: unknown;
    readonly actual: unknown;
  }

  export interface IOptions {
    /** Names of the expected thing that have another one in the actual thing. */
    readonly renamed?: Readonly<Record<string, string>>;

    /**
     * The actual thing approximates the expected one on purpose. Its frames and sizes may miss
     * by what `IAutoMovieVisualApproximationPolicy` allows of the feature that stands there.
     */
    readonly approximate?: true;
  }
}
