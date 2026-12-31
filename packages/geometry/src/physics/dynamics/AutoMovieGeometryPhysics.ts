import type {
  AutoMovieVector2Tuple,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieGeometryError,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalHullMass,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as preparePhysicalShapeBoundsModule from "../../internal/physical-bounds/preparePhysicalShapeBounds";
import * as preparePhysicalShapeBoundsLowestModule from "../../internal/physical-bounds/preparePhysicalShapeBoundsLowest";
import * as capsuleMassModule from "../../internal/physical-mass-properties/capsuleMass";
import * as combineMassPropertiesModule from "../../internal/physical-mass-properties/combineMassProperties";
import * as hullFacesMassModule from "../../internal/physical-mass-properties/hullFacesMass";
import * as prepareShapePairContactModule from "../../internal/physical-pair-contact/prepareShapePairContact";
import * as preparePhysicalShapeNearestModule from "../../internal/physical-shape-reads/preparePhysicalShapeNearest";
import * as preparePhysicalShapeSpanModule from "../../internal/physical-shape-reads/preparePhysicalShapeSpan";
import { preparePhysicalShapeDistanceRead } from "../../internal/physical-shape/query/preparePhysicalShapeDistanceRead";
import * as prepareSubmergedVolumeModule from "../../internal/submersion/prepareSubmergedVolume";
import * as projectedTriangleCoverModule from "../../internal/submersion/projectedTriangleCover";
import * as listGroundCornersModule from "../../internal/surface-gap/listGroundCorners";

/** Mass properties and geometric queries on supplied solids. */
export namespace AutoMovieGeometryPhysics {
  /** A solid ready to cut by planes in its local frame. */
  export interface ISubmergedVolume {
    /** Maximum reach from its origin, in metres, measured when read. */
    readonly arm: number;

    /**
     * Give the least and the greatest cubic metres where height + x X + y Y + z Z is
     * nonpositive. Every kind of solid has an exact cut, so both are equal.
     * Supply the local unit normal (x,y,z) and the origin's height in metres.
     * When requested, overwrite gradient slots 0 through 3 with the partials
     * of the volume in height, x, y, z order.
     */
    readonly below: (
      height: number,
      x: number,
      y: number,
      z: number,
      gradient?: number[],
    ) => readonly [number, number];
  }

  /** Bind a solid once, returning null for terrain and open meshes. */
  export function prepareSubmergedVolume(solid: IAutoMovieRigSolid): ISubmergedVolume | null {
    return prepareSubmergedVolumeModule.prepareSubmergedVolume(solid);
  }

  /**
   * Measure the common area in square metres of two projected triangles.
   * Optionally overwrite six gradient slots with the X and Z partials of
   * each moving corner in order. Coincident edges contribute half weight.
   * The area is Infinity where the clipping exceeds binary64.
   */
  export function projectedTriangleCover(
    moving: readonly AutoMovieVector2Tuple[],
    fixed: readonly AutoMovieVector2Tuple[],
    gradient?: number[],
  ): number {
    return projectedTriangleCoverModule.projectedTriangleCover(moving, fixed, gradient);
  }

  /**
   * Triangulate the ground before building a clearance tree, returning null for
   * a rule without a face. The listener hears what the triangles do not cover.
   */
  export function listGroundCorners(
    ground: IAutoMovieEnvironmentGroundGeometry,
    tell: (finding: IAutoMovieGeometryError) => void,
  ): ReturnType<typeof listGroundCornersModule.listGroundCorners> {
    return listGroundCornersModule.listGroundCorners(ground, tell);
  }

  /** Signed clearance in metres from a segment with optional endpoint radii. */
  export type SegmentDistance = (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    taper?: readonly [number, number],
  ) => number;

  /** Bind a shape and then its pose for repeated world segment queries. */
  export function preparePhysicalShapeSegmentDistance(
    shape: IAutoMoviePhysicalShape,
  ): (pose: IAutoMovieRigidTransform) => SegmentDistance {
    return preparePhysicalShapeDistanceRead(shape);
  }

  /** Bind the world-axis bounds, optionally enclosing placement error for broad phase. */
  export function preparePhysicalShapeBounds(
    shape: IAutoMoviePhysicalShape,
    outward?: boolean,
  ): (pose: IAutoMovieRigidTransform) => IAutoMoviePhysicalShapeBounds.IResult {
    return preparePhysicalShapeBoundsModule.preparePhysicalShapeBounds(shape, outward);
  }

  /** Bind the least world Y of the placed shape. */
  export function preparePhysicalShapeBoundsLowest(
    shape: IAutoMoviePhysicalShape,
  ): (pose: IAutoMovieRigidTransform) => number {
    return preparePhysicalShapeBoundsLowestModule.preparePhysicalShapeBoundsLowest(shape);
  }

  /**
   * Combine masses, centres and principal tensors in one frame.
   *
   * An empty list, an improper part or an unrepresentable whole raises an Error.
   */
  export function combineMassProperties(
    parts: readonly IAutoMovieCombinePhysicalMassProperties.IPart[],
  ): IAutoMovieCombinePhysicalMassProperties.IPart {
    return combineMassPropertiesModule.combineMassProperties(parts);
  }

  export interface ICapsuleMass {
    /** Volume in cubic metres. */
    readonly volume: number;
    /** Centroidal moments per kilogram in square metres, with Y along the capsule. */
    readonly inertia: IAutoMovieVector3;
  }

  /**
   * Integrate a uniform capsule about its centre.
   *
   * Supply the positive radius and nonnegative cylindrical half-length in metres.
   * Zero half-length gives a sphere. Invalid dimensions or unrepresentable
   * mass properties raise a RangeError.
   */
  export function capsuleMass(radius: number, halfLength: number): ICapsuleMass {
    return capsuleMassModule.capsuleMass(radius, halfLength);
  }

  /**
   * Integrate the volume, centroid and moments per kilogram of a hull with known
   * faces. A hull without a volume raises an Error.
   */
  export function hullFacesMass(
    hull: Pick<IAutoMoviePhysicalHullFaces.IHull, "centre" | "faces">,
  ): IAutoMoviePhysicalHullMass.IResult {
    return hullFacesMassModule.hullFacesMass(hull);
  }

  /**
   * Bind two shapes for signed contact with an optional inclusive prediction.
   *
   * A supplied bounds record receives the downward, upward and nearest
   * rounded gaps in metres, including when the prediction excludes contact.
   */
  export function prepareShapePairContact(
    shapeA: IAutoMoviePhysicalShape,
    shapeB: IAutoMoviePhysicalShape,
  ): ReturnType<typeof prepareShapePairContactModule.prepareShapePairContact> {
    return prepareShapePairContactModule.prepareShapePairContact(shapeA, shapeB);
  }

  /** Bind nearest point and segment queries for a shape, with optional endpoint radii. */
  export function preparePhysicalShapeNearest(
    shape: IAutoMoviePhysicalShape,
    taper?: readonly [number, number],
  ): (
    pose: IAutoMovieRigidTransform,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ) => IAutoMoviePhysicalShapeNearest.IResult {
    return preparePhysicalShapeNearestModule.preparePhysicalShapeNearest(shape, taper);
  }

  /** Bind the projection interval in metres along a unit world direction. */
  export function preparePhysicalShapeSpan(
    shape: IAutoMoviePhysicalShape,
  ): (
    pose: IAutoMovieRigidTransform,
    axis: IAutoMovieVector3,
  ) => readonly [number, number] {
    return preparePhysicalShapeSpanModule.preparePhysicalShapeSpan(shape);
  }
}
