import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMeasure,
} from "@automovie/interface";

import type { IMotionFeatureDirection } from "./IMotionFeatureDirection";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/**
 * A number the displayed film shows at one instant.
 *
 * | Measure | Unit | Example |
 * | --- | --- | --- |
 * | `apart` | m | The fist from the shoulder |
 * | `along` | m | The head's height above the floor |
 * | `speed` | m/s | The palm in a slow push |
 * | `bend` | deg | The knee's flexion |
 * | `angle` | deg | The gaze from its target |
 */
export type IMotionFeatureMeasure =
  | IMotionFeatureMeasure.IApart
  | IMotionFeatureMeasure.IAlong
  | IMotionFeatureMeasure.ISpeed
  | IMotionFeatureMeasure.IBend
  | IMotionFeatureMeasure.IAngle;

/** The variants of {@link IMotionFeatureMeasure}. */
export namespace IMotionFeatureMeasure {
  /** The distance between two points. */
  export interface IApart {
    /** A distance. */
    type: "apart";

    /** One point. */
    a: IMotionFeaturePoint;

    /** The other point. */
    b: IMotionFeaturePoint;

    /** `floor` measures across the floor alone; heights count when absent. */
    on?: "floor";

    /** The body length it is a share of; metres when absent. */
    per?: IBody;
  }

  /** How far along a direction a point lies from the world's origin. */
  export interface IAlong {
    /** A place along a line. */
    type: "along";

    /** The point. */
    point: IMotionFeaturePoint;

    /** The direction, such as world up for a height. */
    direction: IMotionFeatureDirection;
  }

  /** A point's speed over one displayed frame around the instant. */
  export interface ISpeed {
    /** A speed. */
    type: "speed";

    /** The point. */
    point: IMotionFeaturePoint;
  }

  /** A joint's displayed clinical angle. */
  export interface IBend {
    /** A joint angle. */
    type: "bend";

    /** Whose; the first performer when absent. */
    subject?: string;

    /** The bone that starts at the joint, such as `leftLowerLeg` for a knee. */
    bone: AutoMovieHumanoidBone;

    /** The clinical axis. */
    axis: "flexion" | "abduction" | "twist";
  }

  /** The angle between two directions, 0 to 180. */
  export interface IAngle {
    /** An angle between directions. */
    type: "angle";

    /** One direction. */
    a: IMotionFeatureDirection;

    /** The other direction. */
    b: IMotionFeatureDirection;
  }

  /** The sum of some lengths of a body, such as an arm or two shoulder widths. */
  export interface IBody {
    /** Whose; the first performer when absent. */
    subject?: string;

    /** The lengths, at least one. Name one twice to count it twice. */
    lengths: readonly Exclude<keyof IAutoMovieBodyMeasure, "mass">[];
  }
}
