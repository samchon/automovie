import type { IAutoMovieHumanHeadInputs } from "./IAutoMovieHumanHeadInputs";
import type { IAutoMovieHumanHeadNeckCurves } from "./IAutoMovieHumanHeadNeckCurves";

/** Retained neck placement and the active lower-head generating sources. */
export interface IAutoMovieHumanHeadNeck {
  /**
   * Section mean height, distinct from the adopted posterior C7 point,
   * calibration mm.
   */
  level: number;

  /** Centre ahead of the origin. */
  x: number;

  /**
   * Circle-equivalent scale G/(2*pi); this alone does not close a noncircular
   * head-mass section's actual tape.
   */
  radius: number;

  /** The ring's back on the midline, forward place. */
  back: number;

  /**
   * Actual height of that posterior point, distinct from the section mean,
   * calibration mm.
   */
  backLevel: number;

  /** That back's forward run per millimetre of height, `dx/dy`. */
  backSlope: number;

  /**
   * Base tape and resolved heights in calibration mm, scaled once by
   * HeadLayout; absent on retired layout readers.
   */
  base?: IAutoMovieHumanHeadNeck.IBase;

  /**
   * One explicit AP rigid registration from local harmonic prior to the common
   * body frame, calibration mm.
   */
  registration?: IAutoMovieHumanHeadNeck.IRegistration;

  /**
   * Actual lower-head radius/origin and named-height course, authored before
   * the final mass.
   */
  curves?: IAutoMovieHumanHeadNeckCurves.IOutput;
}

/** Named shapes of `IAutoMovieHumanHeadNeck`. */
export namespace IAutoMovieHumanHeadNeck {
  /** The `registration` of `IAutoMovieHumanHeadNeck`. */
  export interface IRegistration {
    /** Prior posterior datum before mapping. */
    priorCervicaleX: number;

    /** Common generating C7 datum. */
    cervicaleX: number;

    /** Actual mapped posterior, preserving the affine map's numeric result. */
    mappedCervicaleX: number;

    /** Exact authored rigid-frame translation. */
    translationX: number;
  }

  /** The neck-base tape with the cervicale's position before registration. */
  export interface IBase extends IAutoMovieHumanHeadInputs.INeckBase {
    /** Posterior X of the local prior before registration, calibration mm. */
    priorCervicaleOrigin: number;
  }
}
