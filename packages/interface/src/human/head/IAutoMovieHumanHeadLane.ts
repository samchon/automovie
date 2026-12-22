import type { IAutoMovieHumanEyeSeat } from "../face/IAutoMovieHumanEyeSeat";

/** The head's joint references and eye globes, calibration mm. */
export namespace IAutoMovieHumanHeadLane {
  /** What the skeleton reads of the head. */
  export interface IOutput {
    /** The neck and head joint references. */
    skeleton: ISkeleton;

    /** The eyeballs' frames. */
    eyes: IAutoMovieHumanEyeSeat[];
  }

  /**
   * Joint references on the axis through the neck and head. The head joint lies
   * between the ears at their tragion height.
   */
  export interface ISkeleton {
    /** The axis at the neck base, mm; not a point of the neck base tape. */
    neckBase: [number, number, number];

    /** The axis at the midpoint of the ears' tragia, mm. */
    occiput: [number, number, number];

    /** The axis at the crown, mm. */
    crown: [number, number, number];

    /** Neck tape radius in calibration mm. */
    neckRadius: number;
  }
}
