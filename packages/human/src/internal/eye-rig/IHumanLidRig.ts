import type {
  AutoMovieSkinHelperBone,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
} from "@automovie/interface";

/** Both eyes' lid helpers, their channel rows and their skin shares. */
export interface IHumanLidRig {
  /** The four lid helpers, each upper lid before its lower one. */
  helpers: IAutoMovieHelperBone[];

  /** The lid channels' rows on the helpers. */
  expressionJoints: IAutoMovieExpressionJoint[];

  /** Each eye's lids, the left eye first. */
  sides: IHumanLidRig.ISide[];

  /**
   * Each vertex's share of the head weight its eye's upper lid takes, the
   * margin over the pupil at one.
   */
  upper: Float64Array;

  /** Each vertex's share of the head weight its eye's lower lid takes. */
  lower: Float64Array;
}
export namespace IHumanLidRig {
  /** One eye's lids. */
  export interface ISide {
    /** The eye the lids turn about. */
    eye: "leftEye" | "rightEye";

    /** The upper lid's helper. */
    upper: AutoMovieSkinHelperBone;

    /** The lower lid's helper. */
    lower: AutoMovieSkinHelperBone;

    /** The globe centre, the eye's rest origin, metres. */
    centre: readonly [number, number, number];

    /** The globe's radius along a rest-frame direction from its centre. */
    radius: (x: number, y: number, z: number) => number;

    /** The angle between the margins over the pupil, degrees. */
    contact: number;

    /** The upper margin's height over the pupil centre at rest, metres. */
    upperMargin: number;

    /** The lower margin's height over the pupil centre at rest, metres. */
    lowerMargin: number;

    /** The vertices within reach of the lids, ascending. */
    vertices: number[];

    /** Each of `vertices`' rest clearance off the globe, metres. */
    gaps: Float64Array;
  }
}
