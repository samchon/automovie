/**
 * The fold, bust, waist and high-hip landmark heights moved by trunk paths.
 *
 * The interface package owns these declarations; AutoMovieHumanTrunkKeys in
 * Human supplies their runtime values.
 */
export namespace IAutoMovieHumanTrunkKeys {
  /** The landmark heights the paths move. */
  export type Heights = Record<"fold" | "bust" | "waist" | "highHip", number>;
}
