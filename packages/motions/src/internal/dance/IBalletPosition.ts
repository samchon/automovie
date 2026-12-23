/**
 * Where the feet stand in a ballet position, by the middle of each heel, so that it holds
 * for every turnout.
 */
export interface IBalletPosition {
  /** The supporting foot, the left one of a figure done on the right. */
  readonly support: IBalletPosition.IHeel;

  /** The working foot. */
  readonly working: IBalletPosition.IHeel;
}

/** The parts of an {@link IBalletPosition}. */
export namespace IBalletPosition {
  /** One heel, from under the middle of the body. */
  export interface IHeel {
    /** To its own side; under the middle when absent. */
    readonly out?: ILength;

    /** Ahead; under the middle when absent. */
    readonly ahead?: ILength;
  }

  /** Shares of the dancer's own foot, added together. */
  export interface ILength {
    readonly footLength?: number;
    readonly footBreadth?: number;
  }
}
