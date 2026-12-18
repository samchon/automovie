/**
 * Normalized foot-skin observations, separating projected dorsum heights from
 * toe skin reaches.
 *
 * The interface package owns these declarations; AutoMovieHumanFootPlaces in
 * Human supplies their runtime values.
 */
export namespace IAutoMovieHumanFootPlaces {
  /** Dorsum height per body-X span, at projected shares from heel X. */
  export type Forefoot = readonly IForefootItem[];

  /**
   * The toes, medial (the hallux) to lateral: each one's foremost skin ahead of
   * the heel along the foot's axis and its end joint's place across that axis
   * toward the little toe, per foot length. The foot's breadth is applied by
   * the consumer. Across places are not toe breadths; gap-based width packing
   * is a construction proxy. Combining the two gives a generated apex, not an
   * observed three-dimensional tip.
   */
  export type Toes = readonly IToesItem[];

  /** One element of `Forefoot`. */
  export interface IForefootItem {
    /**
     * Projected body-X station ahead of heel X divided by the foot's body-X
     * span.
     */
    readonly share: number;
    /** Dorsum height divided by the foot's projected body-X span. */
    readonly height: number;
  }

  /** One element of `Toes`. */
  export interface IToesItem {
    /** Toe tip's forward reach divided by foot length. */
    readonly tip: number;
    /** The toe's end joint across the foot's axis divided by foot length. */
    readonly across: number;
  }
}
