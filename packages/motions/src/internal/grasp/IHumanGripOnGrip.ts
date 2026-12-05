import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A hand holding an affordance.
 */
export interface IHumanGripOnGrip {
  /**
   * The prop.
   */
  subject: string;
  /**
   * The affordance id on the prop.
   */
  affordance: string;
  /**
   * The hand.
   */
  side: AutoMovieHumanSide;
  /**
   * The grip kind; the affordance's own when absent.
   */
  kind?: AutoMovieGripKind;
  /**
   * The elbow hint the law gives the arm, world metres.
   */
  bend: IAutoMovieVector3;
}
