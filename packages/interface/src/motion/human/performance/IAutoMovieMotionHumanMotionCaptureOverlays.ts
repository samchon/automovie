import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * What a motion case draws over its figures, as the case measured it: paths a
 * point travelled, points it aimed at, and contact samples with how far each
 * slid against a limit. Points are world metres of the canonical frame (+Y up),
 * colours sRGB hex.
 *
 * `markMotionCaptureCase` turns them into inspection marks; the capture
 * harness's cases fill them.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanMotionCaptureOverlays {
  /** Polylines in world metres, each in its colour. */
  trails: IAutoMovieMotionHumanMotionCaptureOverlays.ITrail[];

  /**
   * Marked world points, each with the radius in metres it was aimed within and
   * its colour.
   */
  targets: IAutoMovieMotionHumanMotionCaptureOverlays.ITarget[];

  /** Sets of points with a drift in metres against the set's limit in metres. */
  drift: IAutoMovieMotionHumanMotionCaptureOverlays.IDriftItem[];
}

/** Named shapes of `IAutoMovieMotionHumanMotionCaptureOverlays`. */
export namespace IAutoMovieMotionHumanMotionCaptureOverlays {
  /** One element of `trails` of `IAutoMovieMotionHumanMotionCaptureOverlays`. */
  export interface ITrail {
    /** Packed sRGB colour used to draw this diagnostic overlay. */
    color: number;
    /** Ordered world-space trail samples in metres. */
    points: IAutoMovieVector3[];
  }

  /** One element of `targets` of `IAutoMovieMotionHumanMotionCaptureOverlays`. */
  export interface ITarget {
    /** World-space sample or marker centre, metres. */
    at: IAutoMovieVector3;
    /** Marker radius in metres. */
    radius: number;
    /** Packed sRGB colour used to draw this diagnostic overlay. */
    color: number;
  }

  /**
   * One element of `samples` of one element of `drift` of
   * `IAutoMovieMotionHumanMotionCaptureOverlays`.
   */
  export interface IDriftItemSample {
    /** World-space sample or marker centre, metres. */
    at: IAutoMovieVector3;
    /** Measured support displacement from its reference point, metres. */
    drift: number;
  }

  /** One element of `drift` of `IAutoMovieMotionHumanMotionCaptureOverlays`. */
  export interface IDriftItem {
    /** Ordered support-drift samples; empty means no drift points to draw. */
    samples: IAutoMovieMotionHumanMotionCaptureOverlays.IDriftItemSample[];
    /** Support-drift acceptance threshold, metres. */
    limit: number;
  }
}
