import type { IAutoMovieVector3 } from "@automovie/interface";

import { modelSolidCore as core } from "../../internal/model-runtime/modelSolidCore";
import { preparePhysicalShapeBounds as bounds } from "../../internal/physical-bounds/preparePhysicalShapeBounds";
import { preparePhysicalShapeBoundsLowest as lowest } from "../../internal/physical-bounds/preparePhysicalShapeBoundsLowest";
import { capsuleMass as capsule } from "../../internal/physical-mass-properties/capsuleMass";
import { combineMassProperties as combine } from "../../internal/physical-mass-properties/combineMassProperties";
import { hullFacesMass as mass } from "../../internal/physical-mass-properties/hullFacesMass";
import { prepareShapePairContact as pairContact } from "../../internal/physical-pair-contact/prepareShapePairContact";
import { preparePhysicalShapeNearest as nearest } from "../../internal/physical-shape-reads/preparePhysicalShapeNearest";
import { preparePhysicalShapeSpan as span } from "../../internal/physical-shape-reads/preparePhysicalShapeSpan";
import { preparePhysicalShapeSupport as support } from "../../internal/physical-shape-reads/preparePhysicalShapeSupport";
import { preparePhysicalSupportPoint as supportPoint } from "../../internal/physical-shape-reads/preparePhysicalSupportPoint";
import { preparePhysicalShapeGjk as gjk } from "../../internal/physical-shape/gjk/preparePhysicalShapeGjk";
import { preparePhysicalShapePairDistance as pairDistance } from "../../internal/physical-shape/pair/preparePhysicalShapePairDistance";
import { preparePhysicalShapeDistanceRead } from "../../internal/physical-shape/query/preparePhysicalShapeDistanceRead";

/** Mass properties and geometric queries on supplied solids. */
export namespace AutoMovieGeometryPhysics {
  /** Signed clearance in metres from a segment with optional endpoint radii. */
  export type SegmentDistance = (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    taper?: readonly [number, number],
  ) => number;

  /** Bind a pair of shapes for distance queries at parent poses. */
  export const preparePhysicalShapePairDistance = pairDistance;

  /** Bind a shape and then its pose for repeated world segment queries. */
  export const preparePhysicalShapeSegmentDistance = preparePhysicalShapeDistanceRead;

  /** Bind the exact world-axis bounds of the placed shape. */
  export const preparePhysicalShapeBounds = bounds;

  /** Bind the least world Y of the placed shape. */
  export const preparePhysicalShapeBoundsLowest = lowest;

  /** Bind convex distance bounds at a clearance floor. */
  export const preparePhysicalShapeGjk = gjk;

  /** Apply an optional parent transform and retain the convex core and rounding radius for GJK. */
  export const modelSolidCore = core;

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

  /** Bind the fixed geometry of two shapes for signed contact queries. */
  export const prepareShapePairContact = pairContact;

  /** Bind nearest point and segment queries for a shape. */
  export const preparePhysicalShapeNearest = nearest;

  /** Bind the projection interval along a direction. */
  export const preparePhysicalShapeSpan = span;

  /** Bind the extreme point in a supplied direction. */
  export const preparePhysicalShapeSupport = support;

  /** Bind a local support point for placement in world space. */
  export const preparePhysicalSupportPoint = supportPoint;
}
