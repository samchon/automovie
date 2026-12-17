import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/** A direction of the displayed film, named by what it belongs to. */
export type IMotionFeatureDirection =
  | IMotionFeatureDirection.IWorld
  | IMotionFeatureDirection.IFacing
  | IMotionFeatureDirection.IToward
  | IMotionFeatureDirection.IForward
  | IMotionFeatureDirection.IHeading
  | IMotionFeatureDirection.IAxis;

/** The variants of {@link IMotionFeatureDirection}. */
export namespace IMotionFeatureDirection {
  /** A fixed world direction, such as up. */
  export interface IWorld {
    /** A world direction. */
    type: "world";

    /** The direction, of any length above 0. */
    direction: IAutoMovieVector3;
  }

  /** The way the surface at a point faces, such as a palm forward. */
  export interface IFacing {
    /** A surface's outward normal. */
    type: "facing";

    /** A region, a contact place, a site or a world point with a normal. */
    point: IMotionFeaturePoint;
  }

  /** From one point to another, such as from the eye to its target. */
  export interface IToward {
    /** A line of sight. */
    type: "toward";

    /** Where it starts. */
    from: IMotionFeaturePoint;

    /** Where it goes. */
    to: IMotionFeaturePoint;
  }

  /** A bone's forward, +Z at rest: `leftEye` for the gaze, `head` for the face. */
  export interface IForward {
    /** A bone's forward. */
    type: "forward";

    /** Whose; the first performer when absent. */
    subject?: string;

    /** The bone. */
    bone: AutoMovieHumanoidBone;
  }

  /** The way a body faces on the floor. */
  export interface IHeading {
    /** A heading. */
    type: "heading";

    /** Whose; the first performer when absent. */
    subject?: string;
  }

  /** An axis of a prop as it is displayed, such as a tray's up. */
  export interface IAxis {
    /** A prop's axis. */
    type: "axis";

    /** The prop. */
    prop: string;

    /** The axis in the prop's own frame, of any length above 0. */
    axis: IAutoMovieVector3;
  }
}
