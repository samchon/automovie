import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** One movement of the body under a worn garment. */
export interface IAutoMovieGarmentStep {
  /**
   * Seconds that the movement takes.
   *
   * @exclusiveMinimum 0
   */
  readonly duration: number;

  /** World `XYZ` metres of the body's skin at the end, in the wearer's vertex order. */
  readonly positions: ArrayLike<number>;

  /**
   * Where the origin of the pieces' placements stands on the body at the end.
   * Held openings follow its height.
   */
  readonly at: IAutoMovieVector3;

  /**
   * Coulomb coefficient between the cloth and what it touches, or 0 for cloth
   * that slides freely.
   *
   * @minimum 0
   */
  readonly friction: number;

  /** What a hand, a hook or a bone holds of the garment. Nothing when absent. */
  readonly grips?: readonly IAutoMovieGarmentStep.IGrip[];
}

/** Parts of {@link IAutoMovieGarmentStep}. */
export namespace IAutoMovieGarmentStep {
  /** One held point of the garment. */
  export interface IGrip {
    /** Physical particle of the cut's topology, held once. */
    readonly particle: number;

    /** Where it stands at the end of the movement, in world metres. */
    readonly position: IAutoMovieVector3;
  }
}
