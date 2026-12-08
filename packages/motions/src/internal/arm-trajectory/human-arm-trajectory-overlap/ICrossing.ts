import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";

/**
 * An arm's deepest probe in a collider shape of the other arm, read the same
 * way.
 */
export interface ICrossing {
  /**
   * The arm whose probe it is.
   */
  a: number;
  /**
   * The arm's deepest probe.
   */
  probe: number;
  /**
   * The other arm's shape, placed.
   */
  shape: IAutoMovieMotionHumanArmGeometry.IShape;
  /**
   * The other arm's segment the shape rides on.
   */
  owner: HumanArmSegment;
  /**
   * The shape's bone.
   */
  bone: string;
  /**
   * How far the probe lies below what it may, millimetres.
   */
  short: number;
  /**
   * Whether the pair is a declared rest.
   */
  rested: boolean;
}
