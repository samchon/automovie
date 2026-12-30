import type {
  AutoMovieVector2Tuple,
  IAutoMoviePhysicalShape,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalShapeBounds as bounds } from "../../internal/physical-bounds/preparePhysicalShapeBounds";
import { preparePhysicalShapeBoundsLowest as lowest } from "../../internal/physical-bounds/preparePhysicalShapeBoundsLowest";
import { capsuleMass as capsule } from "../../internal/physical-mass-properties/capsuleMass";
import { combineMassProperties as combine } from "../../internal/physical-mass-properties/combineMassProperties";
import { hullFacesMass as mass } from "../../internal/physical-mass-properties/hullFacesMass";
import { prepareShapePairContact as pairContact } from "../../internal/physical-pair-contact/prepareShapePairContact";
import { preparePhysicalShapeNearest as nearest } from "../../internal/physical-shape-reads/preparePhysicalShapeNearest";
import { preparePhysicalShapeSpan as span } from "../../internal/physical-shape-reads/preparePhysicalShapeSpan";
import { preparePhysicalShapeDistanceRead } from "../../internal/physical-shape/query/preparePhysicalShapeDistanceRead";
import { prepareSubmergedVolume as submerge } from "../../internal/submersion/prepareSubmergedVolume";
import { projectedTriangleCover as cover } from "../../internal/submersion/projectedTriangleCover";
import { listGroundCorners as groundCorners } from "../../internal/surface-gap/listGroundCorners";

/** Mass properties and geometric queries on supplied solids. */
export namespace AutoMovieGeometryPhysics {
  /** A solid ready to cut by planes in its local frame. */
  export interface ISubmergedVolume {
    /** Maximum reach from its origin, in metres. */
    readonly arm: number;

    /**
     * Bound the cubic metres where height + x X + y Y + z Z is nonpositive.
     * Supply the local unit normal (x,y,z) and the origin's height in metres.
     * When requested, overwrite gradient slots 0 through 3 with the partials
     * of the mean volume in height, x, y, z order.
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
    return submerge(solid);
  }

  /**
   * Measure the common area in square metres of two projected triangles.
   * Optionally overwrite six gradient slots with the X and Z partials of
   * each moving corner in order. Coincident edges contribute half weight.
   */
  export function projectedTriangleCover(
    moving: readonly AutoMovieVector2Tuple[],
    fixed: readonly AutoMovieVector2Tuple[],
    gradient?: number[],
  ): number {
    return cover(moving, fixed, gradient);
  }

  /** Triangulate the ground and report coverage before building a clearance tree. */
  export const listGroundCorners: typeof groundCorners = groundCorners;

  /** Signed clearance in metres from a segment with optional endpoint radii. */
  export type SegmentDistance = (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    taper?: readonly [number, number],
  ) => number;

  /** Bind a shape and then its pose for repeated world segment queries. */
  export const preparePhysicalShapeSegmentDistance = preparePhysicalShapeDistanceRead;

  /** Bind the world-axis bounds, optionally enclosing placement error for broad phase. */
  export const preparePhysicalShapeBounds = bounds;

  /** Bind the least world Y of the placed shape. */
  export const preparePhysicalShapeBoundsLowest = lowest;

  /** Combine masses, centres and principal tensors in one frame. */
  export const combineMassProperties = combine;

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
  export const capsuleMass = capsule;

  /** Integrate the mass properties of a hull with known faces. */
  export const hullFacesMass = mass;

  /**
   * Bind two shapes for signed contact with an optional inclusive prediction.
   *
   * A supplied bounds record receives the downward, upward and nearest
   * rounded gaps in metres, including when the prediction excludes contact.
   */
  export function prepareShapePairContact(
    shapeA: IAutoMoviePhysicalShape,
    shapeB: IAutoMoviePhysicalShape,
  ): ReturnType<typeof pairContact> {
    return pairContact(shapeA, shapeB);
  }

  /** Bind nearest point and segment queries for a shape. */
  export const preparePhysicalShapeNearest = nearest;

  /** Bind the projection interval along a direction. */
  export const preparePhysicalShapeSpan = span;
}
