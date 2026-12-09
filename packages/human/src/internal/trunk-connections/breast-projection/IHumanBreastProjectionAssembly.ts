import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
} from "@automovie/interface";

/** Minimal reference assembly view required to prepare affine breast projection reliefs. */
export interface IHumanBreastProjectionAssembly {
  /** Body families supplying trunk name and positive-side breast path centres. */
  readonly body: {
    readonly trunk: { readonly name: string };
    readonly breast: { readonly centres: readonly AutoMovieVector3Tuple[] };
  };
  /** Mammary port loops on the trunk chart (`[left, right]`). */
  readonly roots: {
    readonly breast: readonly [
      IAutoMovieConstructionPortLoop,
      IAutoMovieConstructionPortLoop,
    ];
  };
}
