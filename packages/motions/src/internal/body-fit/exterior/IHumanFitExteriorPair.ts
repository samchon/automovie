import type {
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalShapePairContact,
} from "@automovie/interface";

/**
 * A measured pair at the fit's current pose.
 */
export interface IHumanFitExteriorPair {
  /**
   * The name of this shape-pair row, stable across the fit's iterations.
   */
  key: string;

  /**
   * The index of the moving segment among the prepared segments.
   */
  segment: number;

  /**
   * The moving bone that carries the body's collider.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * The obstacle's owning scene subject.
   */
  subject: string;

  /**
   * The obstacle's material part.
   */
  part: string;

  /**
   * Actual signed gap and the two world surface witnesses, in metres.
   */
  contact: IAutoMoviePhysicalShapePairContact;

  /**
   * This pair is the minimum of one named held contact group.
   */
  held?: true;

  /**
   * The target interior clearance of this ordinary pair, in metres.
   */
  clearance?: number;
}
