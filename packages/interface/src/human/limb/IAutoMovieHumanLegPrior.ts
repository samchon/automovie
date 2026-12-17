/**
 * Leg placement driven by public body measures.
 *
 * The interface package owns these declarations; AutoMovieHumanLegPrior in
 * Human supplies their runtime values.
 */
export namespace IAutoMovieHumanLegPrior {
  /** The ankle centre ahead of the origin as a line, world millimetres. */
  export interface IAnkle {
    /** Constant. */
    offset: number;

    /** Per unit of the fat control. */
    fat: number;

    /** Per unit of the muscularity control. */
    muscularity: number;
  }

  /** The prior's channels. */
  export interface IPrior {
    /** Forward place of the ankle centre. */
    ankle: IAnkle;
  }
}
