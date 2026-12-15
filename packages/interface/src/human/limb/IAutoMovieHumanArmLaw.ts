import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/**
 * The arm's sections for one side, in the left frame: a one-parameter family of
 * planes from the hand's branch (low parameter) through the heel, the forearm
 * and the upper arm to the level shoulder ring (high parameter). The hand's
 * solve reads its wrist, crease and girth; the chain reads its layers, planes
 * and points.
 */
export interface IAutoMovieHumanArmLaw {
  /** Hand origin, mm. */
  wrist: AutoMovieVector3Tuple;

  /** Elbow centre, mm. */
  elbow: AutoMovieVector3Tuple;

  /** Centre of the section at the wrist crease, mm. */
  crease: AutoMovieVector3Tuple;

  /** Layer parameters from the bottom. */
  layers: number[];

  /** Normal of the section plane at a parameter, toward the shoulder. */
  normal(q: number): AutoMovieVector3Tuple;

  /** Prepare a section plane before reading its points by phase. */
  prepareSection(q: number): IAutoMovieHumanArmLaw.ISection;

  /**
   * Hull perimeter of the forearm's tube cut by a plane through a point, mm;
   * the plane's normal faces the shoulder, as the tube's sections do.
   */
  girth(point: AutoMovieVector3Tuple, normal: AutoMovieVector3Tuple): number;
}

/** The section planes an arm law reads. */
export namespace IAutoMovieHumanArmLaw {
  /** One section plane and the reader of its outline. */
  export interface ISection {
    /** A point the section plane passes through. */
    anchor: AutoMovieVector3Tuple;

    /** Section-plane normal toward the shoulder. */
    normal: AutoMovieVector3Tuple;

    /** Point of this section at an outline phase. */
    point: (t: number) => AutoMovieVector3Tuple;
  }
}
