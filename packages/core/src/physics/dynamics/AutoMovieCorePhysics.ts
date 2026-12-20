import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePhysicalShapeBounds as bounds } from "../../internal/physical-bounds/preparePhysicalShapeBounds";
import { preparePhysicalShapeBoundsLowest as lowest } from "../../internal/physical-bounds/preparePhysicalShapeBoundsLowest";
import { prepareMeasurePhysicalJointLimits as measureLimits } from "../../internal/physical-joint-targets/prepareMeasurePhysicalJointLimits";
import { prepareSolvePhysicalArticulationTargets as solveTargets } from "../../internal/physical-joint-targets/prepareSolvePhysicalArticulationTargets";
import { combineMassProperties as combine } from "../../internal/physical-mass-properties/combineMassProperties";
import { hullFacesMass as mass } from "../../internal/physical-mass-properties/hullFacesMass";
import { prepareShapePairContact as pairContact } from "../../internal/physical-pair-contact/prepareShapePairContact";
import { isPhysicalProfilePairExcluded as excluded } from "../../internal/physical-profile/isPhysicalProfilePairExcluded";
import { preparePhysicalShapeNearest as nearest } from "../../internal/physical-shape-reads/preparePhysicalShapeNearest";
import { preparePhysicalShapeSpan as span } from "../../internal/physical-shape-reads/preparePhysicalShapeSpan";
import { preparePhysicalShapeSupport as support } from "../../internal/physical-shape-reads/preparePhysicalShapeSupport";
import { preparePhysicalSupportPoint as supportPoint } from "../../internal/physical-shape-reads/preparePhysicalSupportPoint";
import { preparePhysicalShapeGjk as gjk } from "../../internal/physical-shape/gjk/preparePhysicalShapeGjk";
import { preparePhysicalShapePairDistance as pairDistance } from "../../internal/physical-shape/pair/preparePhysicalShapePairDistance";
import { preparePhysicalShapeDistanceRead } from "../../internal/physical-shape/query/preparePhysicalShapeDistanceRead";

/** Mass properties, joint targets and geometric queries on supplied solids. */
export namespace AutoMovieCorePhysics {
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

  /** Combine masses, centres and principal tensors in one frame. */
  export const combineMassProperties = combine;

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

  /** Measure excursions beyond the supplied joint limits. */
  export const prepareMeasurePhysicalJointLimits = measureLimits;

  /** Bind the articulated fit used by the standing pose. */
  export const prepareSolvePhysicalArticulationTargets = solveTargets;

  /** Check the profile's pair exclusions for the two given segments. */
  export const isPhysicalProfilePairExcluded = excluded;
}
