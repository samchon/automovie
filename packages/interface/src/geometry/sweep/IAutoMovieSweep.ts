import type { IAutoMovieQuaternion } from "../primitive/IAutoMovieQuaternion";
import type { IAutoMovieSweepByDirection } from "./IAutoMovieSweepByDirection";
import type { IAutoMovieSweepByParameter } from "./IAutoMovieSweepByParameter";
import type { IAutoMovieSweepSection } from "./IAutoMovieSweepSection";
import type { IAutoMovieSweepSpine } from "./IAutoMovieSweepSpine";

/**
 * Authored closed section family carried along a spine in model metres.
 * Stations set its shape, optional guides and features modify it, and the scale
 * profile applies last.
 *
 * Direction correspondence samples a C2 tension spline along station profiles,
 * applies corrections from silhouette guides at angular grid directions and
 * reconstructs radii linearly between samples. Compact feature fields modify
 * those radii, then the scale profile multiplies the result. The tension is
 * raised until no part of the spline passes its knots by more than a tenth of
 * the change around them.
 */
export type IAutoMovieSweep =
  | IAutoMovieSweepByDirection
  | IAutoMovieSweepByParameter;

/** Authored station, profile and feature records for a sweep's section family. */
export namespace IAutoMovieSweep {
  /** What both ways of pairing the sections share. */
  export interface IBase {
    /**
     * Authored path and starting plane direction in model metres. Its control
     * polygon sets the normalized chord-length coordinate.
     */
    spine: IAutoMovieSweepSpine;

    /**
     * Transported planes follow the rotation-minimizing frame. Fixed planes
     * carry the initial axes along the spine. Omission selects transported.
     *
     * A station rotation applies relative to the carried basis in either mode.
     * For a fixed basis, choose a spine that advances out of the carried plane
     * so successive sections span a volume.
     */
    orientation?: "transported" | "fixed";

    /**
     * Optional positive dimensionless scale profile held in chord-length
     * coordinates and applied after section, guide and feature evaluation.
     * Omission gives unit scale.
     *
     * Provide at least two finite positive samples spanning 0 to 1, with
     * strictly increasing coordinates. Query the resulting profile only where
     * its positive scale remains representable.
     *
     * @minItems 2
     */
    scale?: IAutoMovieSweep.IKnot[];
  }

  /**
   * One authored cross-section, chord-length station label and optional plane
   * rotation.
   */
  export interface IStation {
    /**
     * Finite normalized chord-length coordinate in [0, 1], increasing across
     * stations.
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;

    /**
     * Outer section in its local metre plane. Supply a star-shaped section for
     * direction correspondence or a simple curve for parameter correspondence.
     */
    section: IAutoMovieSweepSection;

    /** Only a sweep paired by parameter has holes. */
    holes?: never;

    /**
     * Optional finite nonzero model-frame quaternion taking the three
     * coordinate axes to the station plane basis. The compiled relative turn is
     * interpolated along the carried frame.
     *
     * A missing rotation gives no relative turn at this station. The carried
     * frame is turned between stations through normalized linear
     * interpolation.
     */
    rotation?: IAutoMovieQuaternion;
  }

  /** A station of a sweep paired by parameter, which may have holes. */
  export interface IParameterStation extends Omit<IStation, "holes"> {
    /**
     * Interior section loops in matching order at every station. Keep holes
     * inside the outer loop and separate from each other.
     */
    holes?: IAutoMovieSweepSection[];
  }

  /** An authored polar direction and its radius profile along the sweep. */
  export interface IGuide {
    /**
     * Finite counterclockwise angle in radians from the section's first axis.
     * Guide directions must be distinct after wrapping.
     */
    angle: number;

    /**
     * Positive finite metre radii at strictly increasing normalized spine
     * coordinates from 0 through 1, with at least two knots.
     *
     * @minItems 2
     */
    radii: IAutoMovieSweep.IKnot[];
  }

  /**
   * An authored chord-coordinate profile sample with a scalar radius or scale
   * value.
   */
  export interface IKnot {
    /**
     * Finite normalized chord-length coordinate in [0, 1], ordered within its
     * profile.
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;

    /**
     * Positive finite authored profile value. A guide interprets it in metres
     * and a scale profile interprets it as dimensionless.
     *
     * @exclusiveMinimum 0
     */
    value: number;
  }

  /**
   * Radius target or signed offset along a path, fading across a compact band
   * before final sweep scale.
   *
   * A centripetal cubic path in chord and angle coordinates uses compact
   * falloff `(1 - (d / width)^2)^3` within the band. The local search is
   * approximate. Nearest-branch changes and overlapping bands can alter exact
   * guide passage or introduce a crease.
   */
  export type IFeature = IRadiusFeature | IOffsetFeature;

  /** The band that every feature fades across. */
  export interface IFeatureBase {
    /**
     * Positive finite half-width in metres for the compact radial correction
     * band.
     *
     * @exclusiveMinimum 0
     */
    width: number;
  }

  /** A feature that carries the surface to stated radii. */
  export interface IRadiusFeature extends IFeatureBase {
    /** Discriminator. */
    type: "radius";

    /**
     * At least two authored path points.
     *
     * @minItems 2
     */
    points: IRadiusPoint[];
  }

  /** A feature that moves the surface by stated distances. */
  export interface IOffsetFeature extends IFeatureBase {
    /** Discriminator. */
    type: "offset";

    /**
     * At least two authored path points.
     *
     * @minItems 2
     */
    points: IOffsetPoint[];
  }

  /** A point on the path of either feature. */
  export type IFeaturePoint = IRadiusPoint | IOffsetPoint;

  /** One chord and polar coordinate on a feature's path. */
  export interface IPathPoint {
    /**
     * Finite normalized chord coordinate in [0, 1]. Feature order follows the
     * authored path.
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;

    /**
     * Finite counterclockwise angle in radians from the first section axis.
     * Adjacent samples take the shorter wrap.
     */
    angle: number;
  }

  /** A path point with an absolute target radius. */
  export interface IRadiusPoint extends IPathPoint {
    /**
     * Positive finite target radius in metres from the spine point.
     *
     * @exclusiveMinimum 0
     */
    radius: number;
  }

  /** A path point with a signed radial displacement. */
  export interface IOffsetPoint extends IPathPoint {
    /**
     * Finite signed radial change in metres before scale. Positive moves
     * outward.
     */
    offset: number;
  }
}
