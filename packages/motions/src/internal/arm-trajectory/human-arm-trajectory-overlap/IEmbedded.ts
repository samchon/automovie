import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";

/**
 * A corner of the body (`IAutoMovieMotionHumanArmGeometry.IFrame.body`), or an external
 * solid (`exact`), inside a collider shape of the arm, read the same way.
 */
export interface IEmbedded {
  /**
   * The corner's index in the frame's body corners; for a solid,
   * the frame's corner count plus the solid's index in the frame's shapes.
   */
  corner: number;
  /**
   * The corner the arm is moving clear of, or a solid pair's world witness.
   */
  point: IAutoMovieVector3;
  /** Direction in which moving the arm's witness increases solid separation. */
  direction?: IAutoMovieVector3;
  /**
   * The arm's shape, placed.
   */
  shape: IAutoMovieMotionHumanArmGeometry.IShape;
  /**
   * The shape's index among the arm's colliders
   * (`placeHumanArmGeometry`).
   */
  index: number;
  /**
   * The arm's segment the shape rides on.
   */
  owner: HumanArmSegment;
  /**
   * The corner's bone.
   */
  bone: string;
  /**
   * How far the corner lies below what it may, millimetres.
   */
  short: number;
  /**
   * Whether the pair is a declared rest.
   */
  rested: boolean;
}
