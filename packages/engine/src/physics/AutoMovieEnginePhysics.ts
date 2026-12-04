import {
  IAutoMovieModel,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type AutoMovieHumanoidBone,
  type AutoMovieImpactKind,
  type IAutoMovieAngleRange,
  type IAutoMovieBone,
  type IAutoMovieClosestSegmentPoints,
  type IAutoMovieCollisionResponse,
  type IAutoMovieCombinePhysicalMassProperties,
  type IAutoMovieCompileImpactEffects,
  type IAutoMovieCompiledEffect,
  type IAutoMovieConfigurePhysicalJointMotor,
  type IAutoMovieContactReceipt,
  type IAutoMovieDerivePhysicalActuators,
  type IAutoMovieDerivePhysicalProfile,
  type IAutoMovieDistributePhysicalSupportWrench,
  type IAutoMovieEffectRecipe,
  type IAutoMovieFootfallPattern,
  type IAutoMovieImpact,
  type IAutoMovieImpactBodyState,
  type IAutoMovieJointAxes,
  type IAutoMovieJointConstraint,
  type IAutoMovieJointPose,
  type IAutoMovieLinearizePhysicalTargetRows,
  type IAutoMovieMeasurePhysicalJointLimits,
  type IAutoMovieMeasurePhysicalMotionConstraint,
  type IAutoMovieMotionGeometry,
  type IAutoMoviePerformanceMode,
  type IAutoMoviePhysicalBalanceReference,
  type IAutoMoviePhysicalContactBinding,
  type IAutoMoviePhysicalContactBindingRows,
  type IAutoMoviePhysicalContactSupportRows,
  type IAutoMoviePhysicalFrame,
  type IAutoMoviePhysicalGravityTorques,
  type IAutoMoviePhysicalHandoff,
  type IAutoMoviePhysicalHullFaces,
  type IAutoMoviePhysicalHullMass,
  type IAutoMoviePhysicalJoint,
  type IAutoMoviePhysicalJointAxis,
  type IAutoMoviePhysicalJointEffort,
  type IAutoMoviePhysicalJointMotorCommand,
  type IAutoMoviePhysicalMaterial,
  type IAutoMoviePhysicalPointBound,
  type IAutoMoviePhysicalProfile,
  type IAutoMoviePhysicalRecoveryState,
  type IAutoMoviePhysicalSegment,
  type IAutoMoviePhysicalSegmentState,
  type IAutoMoviePhysicalShape,
  type IAutoMoviePhysicalShapeBounds,
  type IAutoMoviePhysicalShapeCapsule,
  type IAutoMoviePhysicalShapeHull,
  type IAutoMoviePhysicalShapeNearest,
  type IAutoMoviePhysicalShapePairContact,
  type IAutoMoviePhysicalShapeSphere,
  type IAutoMoviePhysicalShapeSurfaceAnchor,
  type IAutoMoviePhysicalSimulationInput,
  type IAutoMoviePhysicalSupportRootDrop,
  type IAutoMoviePhysicalTargetInterval,
  type IAutoMoviePlanPhysicalContactTargets,
  type IAutoMoviePlanPhysicalFloorSupportTargets,
  type IAutoMoviePlanPhysicalRootSupportTargets,
  type IAutoMoviePlanPhysicalSupportTargets,
  type IAutoMoviePose,
  type IAutoMoviePoses,
  type IAutoMoviePreparePhysicalGeometry,
  type IAutoMoviePrimitiveShape,
  type IAutoMoviePrincipalTensorFrame,
  type IAutoMovieProjectPhysicalSupportReach,
  type IAutoMovieQuadraticRow,
  type IAutoMovieQuaternion,
  type IAutoMovieRecoilPush,
  type IAutoMovieRecordPhysicalContact,
  type IAutoMovieResolvePhysicalSupportRedundancy,
  type IAutoMovieRigidTransform,
  type IAutoMovieSampleContactSurfaceResponse,
  type IAutoMovieSamplePhysicalRecoveryGoal,
  type IAutoMovieSamplePhysicalRecoverySupport,
  type IAutoMovieSamplePhysicalTarget,
  type IAutoMovieSingularDecomposition,
  type IAutoMovieSkeleton,
  type IAutoMovieSolvePhysicalArticulationTargets,
  type IAutoMovieSolvePhysicalChainTarget,
  type IAutoMovieSolvePhysicalCompliantContacts,
  type IAutoMovieSolvePhysicalTargetStep,
  type IAutoMovieSolveQuadraticProgram,
  type IAutoMovieStepPlanner,
  type IAutoMovieSuggestCollisionResponse,
  type IAutoMovieSwingTwistRange,
  type IAutoMovieTrackPhysicalBalanceTargets,
  type IAutoMovieWarmPhysicalSupportTargets,
} from "@automovie/interface";

import { AutoMovieEngineEffect } from "../effectRuntime/AutoMovieEngineEffect";
import { AutoMovieEngineDefaultJointAxes } from "../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineHumanoidJointAxes } from "../kinematics/AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineSwingTwistRange } from "../kinematics/AutoMovieEngineSwingTwistRange";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineMatrix3 } from "../math/AutoMovieEngineMatrix3";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineRenderTarget } from "../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineCanonicalJson } from "../text/AutoMovieEngineCanonicalJson";
import { AutoMovieEnginePhysicalBalance } from "./AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalCoupledTargetError } from "./AutoMovieEnginePhysicalCoupledTargetError";
import { AutoMovieEnginePhysicalHullFaces } from "./AutoMovieEnginePhysicalHullFaces";
import { AutoMovieEnginePhysicalInertiaTensor } from "./AutoMovieEnginePhysicalInertiaTensor";
import { AutoMovieEnginePhysicalJointChart } from "./AutoMovieEnginePhysicalJointChart";
import { AutoMovieEnginePhysicalRecoverySupportGoals } from "./AutoMovieEnginePhysicalRecoverySupportGoals";
import { AutoMovieEnginePhysicalRootBounds } from "./AutoMovieEnginePhysicalRootBounds";
import { AutoMovieEnginePhysicalRotationVector } from "./AutoMovieEnginePhysicalRotationVector";
import { AutoMovieEnginePhysicalSingularBudget } from "./AutoMovieEnginePhysicalSingularBudget";
import { AutoMovieEnginePhysicalStanceBalance } from "./AutoMovieEnginePhysicalStanceBalance";
import { AutoMovieEnginePhysicalSupportFit } from "./AutoMovieEnginePhysicalSupportFit";
import { AutoMovieEnginePhysicalSwingReference } from "./AutoMovieEnginePhysicalSwingReference";
import { AutoMovieEnginePhysicalTargetInterval } from "./AutoMovieEnginePhysicalTargetInterval";
import { AutoMovieEnginePhysicalTracking } from "./AutoMovieEnginePhysicalTracking";
import type { AutoMovieEnginePhysicsContactTypes } from "./AutoMovieEnginePhysicsContactTypes";
import type { AutoMovieEnginePhysicsFaceContactTypes } from "./AutoMovieEnginePhysicsFaceContactTypes";
import type { AutoMovieEnginePhysicsGjkTypes } from "./AutoMovieEnginePhysicsGjkTypes";
import type { AutoMovieEnginePhysicsPairDistanceTypes } from "./AutoMovieEnginePhysicsPairDistanceTypes";
import type { AutoMovieEnginePhysicsTrackingTypes } from "./AutoMovieEnginePhysicsTrackingTypes";
import { AutoMovieEngineStepPlanner } from "./AutoMovieEngineStepPlanner";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "./AutoMovieEngineXpbdCollider";
import { type AutoMovieEngineXpbdJoint } from "./AutoMovieEngineXpbdJoint";
import { type AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import {
  type IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";
import type { IPhysicalContactPoseReference } from "../internal/physical-contact-targets/IPhysicalContactPoseReference";
import type { IPhysicalContactTargetSeed } from "../internal/physical-contact-targets/IPhysicalContactTargetSeed";
import { physicalBoxEdges } from "../internal/physical-shape/pair/physicalBoxEdges";
import { contactReceiptFault } from "../internal/physical-simulation/contactReceiptFault";
import { hasPhysicalHandoff } from "../internal/physical-simulation/hasPhysicalHandoff";
import { isPhysicalActuatorChain } from "../internal/physical-contact-targets/isPhysicalActuatorChain";
import { physicalSegmentIndex } from "../internal/physical-geometry/physicalSegmentIndex";
import { preparePhysicalShapeBounds as bindShapeBounds } from "../internal/physical-bounds/preparePhysicalShapeBounds";
import { preparePhysicalShapeBoundsFromFrame as bindShapeBoundsFromFrame } from "../internal/physical-bounds/preparePhysicalShapeBoundsFromFrame";
import { preparePhysicalShapeBoundsLowest as bindShapeBoundsLowest } from "../internal/physical-bounds/preparePhysicalShapeBoundsLowest";
import { preparePhysicalShapeBoundsLowestFromParent as bindShapeBoundsLowestFromParent } from "../internal/physical-bounds/preparePhysicalShapeBoundsLowestFromParent";
import { preparePhysicalShapeFaceContact as bindPhysicalShapeFaceContact } from "../internal/physical-shape/face-contact/preparePhysicalShapeFaceContact";
import { preparePhysicalShapeFrame } from "../internal/physical-shape/frame/preparePhysicalShapeFrame";
import type { IPhysicalShapeFrame } from "../internal/physical-shape/frame/IPhysicalShapeFrame";
import { physicalShapeGjkCast as castPhysicalShapeGjk } from "../internal/physical-shape/gjk/physicalShapeGjkCast";
import { physicalShapeGjkWitness as readPhysicalShapeGjkWitness } from "../internal/physical-shape/gjk/physicalShapeGjkWitness";
import { preparePhysicalShapeGjk as bindPhysicalShapeGjk } from "../internal/physical-shape/gjk/preparePhysicalShapeGjk";
import { preparePhysicalShapeGjkPair as bindPhysicalShapeGjkPair } from "../internal/physical-shape/gjk/preparePhysicalShapeGjkPair";
import { preparePhysicalShapeGjkSolid as bindPhysicalShapeGjkSolid } from "../internal/physical-shape/gjk/preparePhysicalShapeGjkSolid";
import { preparePhysicalShapeNormal as bindPhysicalShapeNormal } from "../internal/physical-shape/normal/preparePhysicalShapeNormal";
import { preparePhysicalShapePairDistance as bindPhysicalShapePairDistance } from "../internal/physical-shape/pair/preparePhysicalShapePairDistance";
import { readPhysicalShapeWires } from "../internal/physical-shape/pair/readPhysicalShapeWires";
import { physicalShapePenetration } from "../internal/physical-shape/penetration/physicalShapePenetration";
import type { IPhysicalShapePenetration } from "../internal/physical-shape/penetration/IPhysicalShapePenetration";
import { preparePhysicalShapeNearestQuery } from "../internal/physical-shape/query/preparePhysicalShapeNearestQuery";
import { preparePhysicalShapeDistanceRead } from "../internal/physical-shape/query/preparePhysicalShapeDistanceRead";
import { prepareFiniteFaceDistance as bindFiniteFaceDistance } from "../internal/physical-shape/query/prepareFiniteFaceDistance";
import { physicalSupportIdentity as supportIdentity } from "../internal/physical-balance/physicalSupportIdentity";
import { prepareFitPhysicalCoupledTargetGroup } from "../internal/physical-contact-tracking/prepareFitPhysicalCoupledTargetGroup";
import { prepareInitialPhysicalContactTargets } from "../internal/physical-contact-targets/prepareInitialPhysicalContactTargets";
import { preparePhysicalContactBindingAdmission } from "../internal/physical-contact-targets/preparePhysicalContactBindingAdmission";
import { preparePhysicalContactBindingRows } from "../internal/physical-contact-targets/preparePhysicalContactBindingRows";
import { preparePhysicalContactTargetBones } from "../internal/physical-contact-targets/preparePhysicalContactTargetBones";
import { preparePhysicalContactTargetRows } from "./internal/preparePhysicalContactTargetRows";
import { preparePhysicalFloorChainFit } from "../internal/physical-balance/preparePhysicalFloorChainFit";
import { preparePhysicalGeometryContact } from "../internal/physical-geometry/preparePhysicalGeometryContact";
import { preparePhysicalGeometryMinimumY } from "../internal/physical-geometry/preparePhysicalGeometryMinimumY";
import { preparePhysicalGeometryShape } from "../internal/physical-geometry/preparePhysicalGeometryShape";
import { preparePhysicalSupportFootprint } from "./internal/preparePhysicalSupportFootprint";
import { preparePhysicalTargetSampler } from "./internal/preparePhysicalTargetSampler";
import { placePhysicalShapeSupportFrame } from "../internal/physical-shape/support/placePhysicalShapeSupportFrame";
import { preparePlaceShapeSupport } from "../internal/physical-shape/support/preparePlaceShapeSupport";
import type { prepareReadPhysicalScene } from "../internal/physical-simulation/prepareReadPhysicalScene";
import { prepareReadShapeSupport } from "../internal/physical-shape/support/prepareReadShapeSupport";
import { prepareSeedPhysicalChainTarget } from "../internal/physical-simulation/prepareSeedPhysicalChainTarget";
import { prepareSolvePhysicalTargetForest } from "../internal/physical-contact-tracking/prepareSolvePhysicalTargetForest";
import type { IPhysicalContactTrackingBody } from "../internal/physical-contact-tracking/IPhysicalContactTrackingBody";
import type { prepareTrackPhysicalCoupledTargets } from "../internal/physical-contact-tracking/prepareTrackPhysicalCoupledTargets";
import { segmentBoxBound } from "../internal/physical-geometry/segmentBoxBound";
import { prepareSolveHullSegment } from "../internal/convex-hull/physical-hull/prepareSolveHullSegment";
import { readPhysicalShapeHull } from "../internal/convex-hull/physical-hull/readPhysicalShapeHull";
import { tagPhysicalMotionAnchor } from "../internal/physical-motion-measurement/tagPhysicalMotionAnchor";
import { tagPhysicalPointReference } from "../internal/physical-point-bounds/tagPhysicalPointReference";

/** Neutral contact, mass and support geometry operations. */
export namespace AutoMovieEnginePhysics {
  /** One inequality row `a x <= b` in a dense active-set problem. */
  export interface ISolveDenseActiveSetRow {
    /** The row coefficients, one per variable. */
    a: readonly number[];
    /** The row bound. */
    b: number;
  }

  /** A positive-definite quadratic program with inequality rows. */
  export interface ISolveDenseActiveSetProblem {
    /** Symmetric positive-definite objective matrix, row by row. */
    quadratic: readonly (readonly number[])[];
    /** The objective's linear term h in `-h^T x`. */
    linear: readonly number[];
    /** The inequality rows. */
    rows: readonly ISolveDenseActiveSetRow[];
  }

  /** One sparse row `a x = value` or `a x >= value`. */
  export interface ISolveXpbdDualActiveSetRow {
    /** Variable indexes read by the row. */
    indices: number[];
    /** Coefficients aligned with `indices`. */
    weights: number[];
    /** The row's right side. */
    value: number;
  }

  /** A strictly convex diagonal quadratic program. */
  export interface ISolveXpbdDualActiveSetProblem {
    /** Positive objective diagonal. */
    diagonal: number[];
    /** The objective's linear term. */
    linear: number[];
    /** Equality rows. */
    equalities: ISolveXpbdDualActiveSetRow[];
    /** Inequality rows. */
    inequalities: ISolveXpbdDualActiveSetRow[];
    /** Violated inequalities to try first, usually the previous active set. */
    prefer: readonly number[];
  }

  /** The minimizer and inequalities active at it. */
  export interface ISolveXpbdDualActiveSetResult {
    /** The minimizer. */
    primal: number[];
    /** Active inequality indexes. */
    active: number[];
  }

  /** A frozen contact side used by a separation linearization. */
  export interface IPhysicalSeparationSide {
    /** Unit world normal from the first collider toward the second. */
    normal: IAutoMovieVector3;
    /** Separation at the linearized pose, metres. */
    separation: number;
    /** Frozen patch witnesses. */
    witnesses: IPhysicalSeparationWitness[];
  }

  /** A frozen witness point in each collider's local frame. */
  export interface IPhysicalSeparationWitness {
    /** First witness in the first bone frame, metres. */
    localA: IAutoMovieVector3;
    /** Second witness in the second bone frame, metres. */
    localB: IAutoMovieVector3;
    /** Second witness less first at the linearized pose, world metres. */
    difference: IAutoMovieVector3;
  }
  /**
   * Prepare a signed distance reader for two admitted shapes.
   *
   * Each pose places its shape's local transform in the world frame. The
   * result is the least signed distance from either shape's wires to the
   * opposite solid, less the wire's radius, in metres. A negative result
   * measures wire penetration. A sphere uses its centre and a capsule its
   * axis with their respective radii. Box and hull edges use zero radius.
   * Supply the best distance from preceding pairs to read only a lower
   * minimum. The reader returns that distance if neither shape reduces it.
   */
  export function preparePhysicalShapePairDistance(
    shapeA: IAutoMoviePhysicalShape,
    shapeB: IAutoMoviePhysicalShape,
  ): (
    poseA: IAutoMovieRigidTransform,
    poseB: IAutoMovieRigidTransform,
    best?: number,
  ) => number {
    return bindPhysicalShapePairDistance(
      shapeA,
      shapeB,
    );
  }

  /**
   * The wire frame of one shape: a sphere's centre and a capsule's axis widened
   * by their radius, a box's and a hull's edges widened by nothing. A hull's
   * edges are kept per point list.
   *
   * @param shape The shape.
   * @returns Its wire frame, shape-local metres.
   */
  export function physicalShapePairDistanceWires(
    shape: IAutoMoviePhysicalShape,
  ): AutoMovieEnginePhysicsPairDistanceTypes.IWires {
    /*
     * The wire frame of one shape: a sphere's centre and a capsule's axis widened
     * by their radius, a box's and a hull's edges widened by nothing. A hull's
     * edges are kept per point list.
     * Parameter shape: The shape.
     * Returns: Its wire frame, shape-local metres.
     */
    return readPhysicalShapeWires(
      shape,
    );
  }

  /**
   * Read the outward unit normal of a collider at a point of its surface.
   * Spheres use the radial direction, capsules use their nearest axis point,
   * and boxes and hulls use the smooth maximum of their face planes. The
   * fallback applies when the radius or axis offset has no length.
   *
   * @param frame The segment pose.
   * @param shape The collider.
   * @param point The surface point in the frame.
   * @param fallback The direction used when the normal has no direction.
   * @returns The outward unit normal.
   */
  export function preparePhysicalShapeNormal(
    shape: IAutoMoviePhysicalShape,
  ): (
    frame: IAutoMovieRigidTransform,
  ) => (
    point: IAutoMovieVector3,
    fallback: IAutoMovieVector3,
  ) => IAutoMovieVector3 {
    return bindPhysicalShapeNormal(shape);
  }

  /**
   * Read the outward normal of a collider's supporting plane at a point of its
   * surface that lies nearest a preferred direction.
   *
   * A plane through a point of a convex solid's surface leaves the solid behind
   * it only when its outward normal lies in the solid's normal cone at that
   * point (Rockafellar 1970, Convex Analysis, section 23). The cone is one
   * face's normal inside a face, the arc between two faces' normals on a ridge,
   * and the spherical polygon of the faces about a corner. On a sphere's or a
   * capsule's rounded surface it is the one radial normal. A rigid flat face
   * rests on the solid at the point only in such a plane, so this is the normal
   * a flat face laid there takes with the least turn from the preferred one.
   *
   * The preferred direction is returned unchanged where it already lies in the
   * cone. Otherwise the cone's element of greatest dot product with it is
   * returned. Where no plane through the point supports the collider (a point
   * off its surface), the preferred direction is returned as given. Unlike
   * {@link physicalShapeNormal}, whose smooth maximum leans off a face near a
   * ridge, the normal returned here always supports the collider.
   *
   * @param pose The collider's parent pose, world metres.
   * @param shape The collider.
   * @param point The point of its surface, world metres.
   * @param preferred The preferred outward direction, world, unit length.
   * @returns The supporting plane's outward unit normal, world frame.
   */
  export function preparePhysicalShapeSupportingNormal(
    shape: IAutoMoviePhysicalShape,
  ): (
    pose: IAutoMovieRigidTransform,
    point: IAutoMovieVector3,
    preferred: IAutoMovieVector3,
  ) => IAutoMovieVector3 {
    const hull: IAutoMoviePhysicalHullFaces.IHull | undefined =
      shape.kind === "hull"
        ? AutoMovieEnginePhysics.physicalShapeHull(shape)
        : undefined;
    const normalAt: undefined | ReturnType<
      typeof bindPhysicalShapeNormal
    > = shape.kind === "sphere" || shape.kind === "capsule"
      ? bindPhysicalShapeNormal(shape)
      : undefined;
    const placeAt: ReturnType<typeof preparePlaceShapeSupport> =
      preparePlaceShapeSupport(shape);
    const supportAt: ReturnType<typeof prepareReadShapeSupport> =
      prepareReadShapeSupport(shape);
    // A box's faces, with the half extent along each axis, which has one
    // nonzero coordinate.
    const faces: readonly ISupportingFace[] | undefined =
      shape.kind === "box"
        ? AXES.map((axis: IAutoMovieVector3): ISupportingFace => ({
            axis,
            extent:
              axis.x !== 0
                ? shape.halfExtents.x
                : axis.y !== 0
                  ? shape.halfExtents.y
                  : shape.halfExtents.z,
          }))
        : undefined;
    return (
      pose: IAutoMovieRigidTransform,
      point: IAutoMovieVector3,
      preferred: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
    /*
     * The outward normal of the shape's supporting plane at a point of its surface
     * that lies nearest a preferred direction.
     *
     * A plane through a point of a convex solid's surface leaves the solid behind
     * it only when its outward normal lies in the solid's normal cone at that point
     * (Rockafellar 1970, Convex Analysis, section 23, the subdifferential of a
     * support function). The cone is one face's normal inside a face, the arc
     * between two faces' normals on a ridge, and the spherical polygon of the faces
     * about a corner. On a sphere's or a capsule's rounded surface it is the one
     * radial normal. Any other plane through the point cuts the solid. So the
     * preferred direction is kept where it lies in the cone, and otherwise the
     * cone's element of greatest dot product with it is taken. That element is a
     * generator or the nearest point of an arc between two generators. Where no
     * plane through the point supports the shape (a point off its surface), the
     * preferred direction is returned as given.
     * Parameter pose: The shape's parent pose, world metres.
     * Parameter shape: The shape.
     * Parameter point: The point of its surface, world metres.
     * Parameter preferred: The preferred outward direction, world, unit.
     * Returns: The supporting plane's outward unit normal, world frame.
     */
    // A plane through the point with this outward normal leaves the shape
    // behind it.
      const supportOf: ReturnType<ReturnType<typeof prepareReadShapeSupport>> =
      supportAt(placeAt(pose));
      function supports(normal: IAutoMovieVector3): boolean {
        return (
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(supportOf(normal), point),
          normal,
        ) <= ROUNDING
      );
      }
      if (supports(preferred)) return preferred;

    // The cone's generators: the world normals of the faces the point lies on,
    // or a rounded surface's radial normal.
      const generators: IAutoMovieVector3[] = [];
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        pose.rotation,
        shape.transform.rotation,
      );
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(rotation),
        AutoMovieEngineVector3.subtract(
          point,
          AutoMovieEngineVector3.add(
            pose.position,
            AutoMovieEngineQuaternion.rotateVector(
              pose.rotation,
              shape.transform.position,
            ),
          ),
        ),
      );
      if (hull !== undefined) {
        for (const face of hull.faces)
        if (
          Math.abs(AutoMovieEngineVector3.dot(face.normal, local) - face.offset) <=
          hull.tolerance
        )
          generators.push(
            AutoMovieEngineQuaternion.rotateVector(rotation, face.normal),
          );
      } else if (faces !== undefined) {
        for (const { axis, extent } of faces)
        if (AutoMovieEngineVector3.dot(axis, local) >= extent - ROUNDING)
          generators.push(AutoMovieEngineQuaternion.rotateVector(rotation, axis));
      } else
      generators.push(
        normalAt!(pose)(point, preferred),
      );

    // The cone's nearest element to the preferred direction is a generator or
    // the nearest point on the arc between two of them.
      const candidates: IAutoMovieVector3[] = [...generators];
      generators.forEach((a: IAutoMovieVector3, i: number): void => {
      for (const b of generators.slice(i + 1)) {
        const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(a, b);
        const length: number = AutoMovieEngineVector3.length(across);
        if (length <= ROUNDING) continue;
        const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          across,
          1 / length,
        );
        // The preferred direction's projection on the plane of the two, kept
        // where it lies on the arc between them.
        const flat: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          preferred,
          AutoMovieEngineVector3.scale(
            axis,
            AutoMovieEngineVector3.dot(preferred, axis),
          ),
        );
        if (AutoMovieEngineVector3.length(flat) <= ROUNDING) continue;
        const between: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(flat);
        if (
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.cross(a, between),
            axis,
          ) >= 0 &&
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.cross(between, b),
            axis,
          ) >= 0
        )
          candidates.push(between);
      }
    });
      let best: IAutoMovieVector3 | undefined;
      for (const normal of candidates)
      if (
        supports(normal) &&
        (best === undefined ||
          AutoMovieEngineVector3.dot(normal, preferred) >
            AutoMovieEngineVector3.dot(best, preferred))
      )
        best = normal;
      return best ?? preferred;
    };
  }
  /** Measure unsigned distance in metres to an origin-centred local XZ rectangle. */
  export function prepareFiniteFaceDistance(
    halfWidth: number,
    halfDepth: number,
  ): (point: IAutoMovieVector3) => number {
    return bindFiniteFaceDistance(
      halfWidth,
      halfDepth,
    );
  }
  /**
   * Prepare segment distance against one admitted shape.
   *
   * The parent pose places the shape's local transform in the world frame.
   * Bind that pose once to read multiple world segments at the same placement.
   */
  export function preparePhysicalShapeSegmentDistance(
    shape: IAutoMoviePhysicalShape,
  ): (pose: IAutoMovieRigidTransform) => ISegmentDistance {
    return preparePhysicalShapeDistanceRead(shape);
  }

  /**
   * Read the signed distance from a world segment to the placed shape.
   *
   * The result is in metres, negative on overlap. Optional nonnegative radii
   * correspond to `a` and `b` in metres. They interpolate linearly and are
   * subtracted from the point distance before selecting the minimum.
   */
  export type ISegmentDistance = (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    taper?: readonly [number, number],
  ) => number;

  /**
   * Read the exact world-axis bounds of an admitted shape.
   *
   * @param pose Parent pose in world metres and an admitted unit rotation.
   * @param shape Admitted local shape geometry and transform, in metres.
   * @returns Fresh world-axis minimum and maximum coordinates.
   */
  export function preparePhysicalShapeBounds(
    shape: IAutoMoviePhysicalShape,
  ): (pose: IAutoMovieRigidTransform) => IAutoMoviePhysicalShapeBounds.IResult {
    return bindShapeBounds(shape);
  }

  /** The reader of the exact minimum world Y of an admitted placed shape. */
  export function preparePhysicalShapeBoundsLowest(
    shape: IAutoMoviePhysicalShape,
  ): (pose: IAutoMovieRigidTransform) => number {
    return bindShapeBoundsLowest(
      shape,
    );
  }

  /** Return the exact minimum world Y from the parent's Y and rotation. */
  export function preparePhysicalShapeBoundsLowestFromParent(
    shape: IAutoMoviePhysicalShape,
  ): (
    parentY: number,
    parentRotation: IAutoMovieRigidTransform["rotation"],
  ) => number {
    return bindShapeBoundsLowestFromParent(
      shape,
    );
  }

  /** Read exact bounds from an already composed shape frame. */
  export function preparePhysicalShapeBoundsFromFrame(
    shape: IAutoMoviePhysicalShape,
  ): (
    center: IAutoMovieVector3,
    rotation: IAutoMovieRigidTransform["rotation"],
    takeHullPoint?: (point: IAutoMovieVector3) => void,
  ) => IAutoMoviePhysicalShapeBounds.IResult {
    return bindShapeBoundsFromFrame(
      shape,
    );
  }

  /**
   * Read the admitted faces, vertices and radii of a convex hull shape.
   *
   * @param shape A convex-hull collider.
   * @returns Its faces, vertices and bounding radii.
   */
  export function physicalShapeHull(
    shape: IAutoMoviePhysicalShapeHull,
  ): IAutoMoviePhysicalHullFaces.IHull {
    /*
     * The hull of a convex-hull shape: the one built with its record, or, for a
     * record that carries none, the faces of its points computed directly.
     * Parameter shape: A shape of kind `hull`.
     * Returns: Its faces, vertices and bounding radii.
     */
    return readPhysicalShapeHull(shape);
  }

  /**
   * Find the lowest signed contact witness of a placed shape over a bounded
   * face outline. Clearance is measured along face-local +Y; concave boundaries
   * and either outline winding are preserved.
   *
   * Prepare a face outline for repeated shape placements. The column direction
   * is expressed in face space and has nonzero Y. Its default follows the face
   * normal. A terrain owning world-horizontal bounds can pass its local world
   * vertical instead, preserving the same boundary at every height.
   *
   * @param face The face pose.
   * @param outline The bounded face outline in face-local metres.
   * @param column The face-space direction of the contact columns.
   * @returns A reader of the physical collider or emitted round solid, then of
   *   the shape's parent pose, world metres: the selected face witness and
   *   signed clearance, or `undefined`.
   */
  export function preparePhysicalShapeFaceContact(
    face: IAutoMovieRigidTransform,
    outline: readonly IAutoMovieVector3[],
    column?: IAutoMovieVector3,
  ): (
    shape: AutoMovieEnginePhysicsFaceContactTypes.Shape,
  ) => (
    pose: IAutoMovieRigidTransform,
  ) => AutoMovieEnginePhysicsFaceContactTypes.IContact | undefined {
    return bindPhysicalShapeFaceContact(
      face,
      outline,
      column,
    );
  }
  /**
   * Build the touching patch between two convex colliders along a known normal.
   *
   * @param poseA The first shape's parent pose, world metres.
   * @param shapeA The first shape.
   * @param poseB The second shape's parent pose, world metres.
   * @param shapeB The second shape.
   * @param normal Unit world normal from the first shape toward the second.
   * @param band Depth below a support plane still counted as touching, metres.
   * @returns The patch points in hull order; empty for crossing edges.
   */
  export function preparePhysicalShapeContactManifold(
    shapeA: IAutoMoviePhysicalShape,
    shapeB: IAutoMoviePhysicalShape,
    band: number,
  ): (
    poseA: IAutoMovieRigidTransform,
    poseB: IAutoMovieRigidTransform,
    normal: IAutoMovieVector3,
  ) => AutoMovieEnginePhysicsContactTypes.IPoint[] {
    const featureA = preparePhysicalShapeContactFeature(shapeA, band);
    const featureB = preparePhysicalShapeContactFeature(shapeB, band);
    return (poseA, poseB, normal) =>
      readPhysicalShapeContactManifold(
        band,
        featureA(poseA, normal),
        featureB(poseB, AutoMovieEngineVector3.scale(normal, -1)),
        normal,
      );
  }

  /** A collider's support feature at the given pose and direction. */
  export function preparePhysicalShapeContactFeature(
    shape: IAutoMoviePhysicalShape,
    band: number,
  ): (
    pose: IAutoMovieRigidTransform,
    direction: IAutoMovieVector3,
  ) => IAutoMovieVector3[] {
    const feature = preparePhysicalShapeContactFeatureAtBand(shape);
    return (pose, direction) => feature(pose, direction, band);
  }

  /** Intersect two support features along their known contact normal. */
  export function readPhysicalShapeContactManifold(
    band: number,
    first: readonly IAutoMovieVector3[],
    second: readonly IAutoMovieVector3[],
    normal: IAutoMovieVector3,
  ): AutoMovieEnginePhysicsContactTypes.IPoint[] {
    /*
     * The contact manifold of two touching convex colliders along a known normal:
     * the points of the patch where they press, each with its witness on both
     * shapes.
     *
     * Each shape's contact feature is its support set along the normal (the first
     * shape's toward `n`, the second's toward `-n`): the vertices, axis ends or
     * centre within `band` metres of its support plane, a round shape's offset by
     * its radius along the normal. Both features are projected onto the plane
     * perpendicular to `n`, each projection is reduced to its convex hull (Andrew's
     * monotone chain), and the patch is their intersection: the second polygon
     * clipped by the first (Sutherland and Hodgman 1974), a segment clipped to a
     * polygon or to a collinear segment, or the single point of a vertex feature.
     * This is the clipping construction of contact manifolds (Ericson, "Real-Time
     * Collision Detection", 2005, sec. 5.5; Gregorius, "Robust Contact Creation for
     * Physics Simulations", GDC 2015). Every patch vertex is lifted back along `n`
     * onto each feature: a face's plane, an edge's line or a vertex's height, so
     * each point's separation along `n` is the two features' gap there. Crossing
     * edges, which touch at one point, return no point: the caller keeps the
     * nearest-feature witnesses.
     * Parameter normal: Unit world normal from the first shape toward the second.
     * Parameter band: Depth below a support plane still counted as touching, metres.
     * Returns: The patch points in hull order; empty for crossing edges.
     */
    const firstHeight: (p: IAutoMovieVector3) => number = prepareHeight(
      first,
      normal,
    );
    const secondHeight: (p: IAutoMovieVector3) => number = prepareHeight(
      second,
      normal,
    );
    const u: IAutoMovieVector3 = perpendicular(normal);
    const w: IAutoMovieVector3 = AutoMovieEngineVector3.cross(normal, u);
    function flat(p: IAutoMovieVector3): IFlat {
      return {
        x: AutoMovieEngineVector3.dot(p, u),
        y: AutoMovieEngineVector3.dot(p, w),
      };
    }
    const a: IFlat[] = hull(first.map(flat), band);
    const b: IFlat[] = hull(second.map(flat), band);
    const patch: IFlat[] = intersect(a, b, band);
    return patch.map((v: IFlat): AutoMovieEnginePhysicsContactTypes.IPoint => {
      const p: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(u, v.x),
        AutoMovieEngineVector3.scale(w, v.y),
      );
      return {
        pointA: AutoMovieEngineVector3.add(
          p,
          AutoMovieEngineVector3.scale(normal, firstHeight(p)),
        ),
        pointB: AutoMovieEngineVector3.add(
          p,
          AutoMovieEngineVector3.scale(normal, secondHeight(p)),
        ),
      };
    });
  }

  /**
   * Prepare a signed-distance query for live ordered cores and radii.
   *
   * The optional finite floor is inclusive. The reader can stop as soon as
   * its lower endpoint reaches the floor or its upper endpoint falls below
   * it. A missing, zero or nonfinite seed starts at the first vertex pair.
   * Pass a previous axis explicitly when the pair order and frame agree.
   *
   * @param floor Clearance in metres, or omit it to use the GJK gap stop.
   * @returns A reader of two solids and an optional B-to-A seed direction.
   */
  export function preparePhysicalShapeGjk(
    floor?: number,
  ): (
    a: AutoMovieEnginePhysicsGjkTypes.ISolid,
    b: AutoMovieEnginePhysicsGjkTypes.ISolid,
    axis?: IAutoMovieVector3,
  ) => AutoMovieEnginePhysicsGjkTypes.IBound {
    return bindPhysicalShapeGjk(floor);
  }

  /**
   * Prepare the local geometry and inclusive clearance floor of a fixed pair.
   *
   * Read at two parent poses in a common frame, with an optional B-to-A seed.
   * The bounds cover the composed rigid placements in metres. Each read owns
   * its simplex and proof axis.
   */
  export function preparePhysicalShapeGjkPair(
    a: IAutoMoviePhysicalShape,
    b: IAutoMoviePhysicalShape,
    floor?: number,
  ): AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds {
    return bindPhysicalShapeGjkPair(a, b, floor);
  }

  /**
   * Estimate the nonnegative distance and a witness on the second solid.
   *
   * The cold simplex starts with A(-Y) and B(+Y). The witness can lie inside
   * the second solid at overlap. The stopping tolerance is in metres.
   */
  export function physicalShapeGjkWitness(
    a: AutoMovieEnginePhysicsGjkTypes.Support,
    b: AutoMovieEnginePhysicsGjkTypes.Support,
    tolerance: number,
  ): IPhysicalShapeGjkWitnessResult {
    return readPhysicalShapeGjkWitness(a, b, tolerance);
  }

  /**
   * A placed shape as a solid: a sphere's centre, a capsule's axis ends, a
   * box's corners or a hull's vertices in the world, widened by the sphere's or
   * the capsule's radius.
   *
   * @param shape The fixed local shape.
   * @returns A solid reader at a parent pose in world metres.
   */
  export function preparePhysicalShapeGjkSolid(
    shape: IAutoMoviePhysicalShape,
  ): (pose: IAutoMovieRigidTransform) => AutoMovieEnginePhysicsGjkTypes.ISolid {
    return bindPhysicalShapeGjkSolid(shape);
  }

  /**
   * A placed shape's support mapping read in its own frame, for the
   * support-mapped queries (`physicalShapeGjkWitness`): each direction is
   * turned into the shape's frame and one support point taken there (a box by
   * the direction's signs, a capsule from its nearer axis end, a hull by one
   * scan), so no vertex is placed in the world until it is the answer, unlike
   * `preparePhysicalShapeGjkSolid`, which places every vertex. JoltPhysics 7f019b7,
   * `Jolt/Geometry/ConvexSupport.h`, `TransformedConvexObject`.
   *
   * @param shape The fixed local shape.
   * @returns A support reader at a parent pose, including the widening radius.
   */
  export function preparePhysicalShapeGjkSupport(
    shape: IAutoMoviePhysicalShape,
  ): (
    pose: IAutoMovieRigidTransform,
  ) => AutoMovieEnginePhysicsGjkTypes.Support {
    const radius: number =
      shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;
    const own: IAutoMovieRigidTransform = {
      position: { ...shape.transform.position },
      rotation: { ...shape.transform.rotation },
    };
    function core(): (d: IAutoMovieVector3) => IAutoMovieVector3 {
      if (shape.kind === "sphere") return () => ({ x: 0, y: 0, z: 0 });
      if (shape.kind === "capsule") {
        const halfLength: number = shape.halfLength;
        return (d) => ({
          x: 0,
          y: d.y >= 0 ? halfLength : -halfLength,
          z: 0,
        });
      }
      if (shape.kind === "box") {
        const h: IAutoMovieVector3 = { ...shape.halfExtents };
        return (d) => ({
          x: d.x >= 0 ? h.x : -h.x,
          y: d.y >= 0 ? h.y : -h.y,
          z: d.z >= 0 ? h.z : -h.z,
        });
      }
      const points: readonly IAutoMovieVector3[] = shape.points.map(
        (point) => ({
          ...point,
        }),
      );
      return (d) => {
        let best: IAutoMovieVector3 = points[0]!;
        let most: number = -Infinity;
        for (const p of points) {
          const dot: number = p.x * d.x + p.y * d.y + p.z * d.z;
          if (dot > most) {
            most = dot;
            best = p;
          }
        }
        return best;
      };
    }
    const read: (d: IAutoMovieVector3) => IAutoMovieVector3 = core();
    return (
      pose: IAutoMovieRigidTransform,
    ): AutoMovieEnginePhysicsGjkTypes.Support => {
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        pose.rotation,
        own.rotation,
      );
      const inverse: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.inverse(rotation);
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        pose.position,
        AutoMovieEngineQuaternion.rotateVector(pose.rotation, own.position),
      );
      return (direction: IAutoMovieVector3): IAutoMovieVector3 => {
        const d: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          inverse,
          direction,
        );
        const local: IAutoMovieVector3 = read(d);
        const length: number = Math.hypot(d.x, d.y, d.z);
        const widened: IAutoMovieVector3 =
          radius > 0 && length > 0
            ? {
                x: local.x + (d.x / length) * radius,
                y: local.y + (d.y / length) * radius,
                z: local.z + (d.z / length) * radius,
              }
            : local;
        return AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineQuaternion.rotateVector(rotation, widened),
        );
      };
    };
  }

  /**
   * The solid a shape sweeps between two placements, as a convex hull: both
   * placements' core points, widened by the larger radius and by a further
   * margin, the most any point of the shape strays from the straight chord
   * between its two places over the motion.
   *
   * @param from The shape at one end.
   * @param to The same shape at the other end, in the same frame.
   * @param stray The margin, metres, not negative.
   * @returns The cast.
   */
  export function physicalShapeGjkCast(
    from: AutoMovieEnginePhysicsGjkTypes.ISolid,
    to: AutoMovieEnginePhysicsGjkTypes.ISolid,
    stray: number,
  ): AutoMovieEnginePhysicsGjkTypes.ISolid {
    /*
     * The solid a shape sweeps between two placements, as a convex hull: both
     * placements' core points, widened by the larger radius and by a further
     * margin, the most any point of the shape strays from the straight chord
     * between its two places over the motion.
     * Parameter from: The shape at one end.
     * Parameter to: The same shape at the other end, in the same frame.
     * Parameter stray: The margin, metres, not negative.
     * Returns: The cast.
     */
    return castPhysicalShapeGjk(from, to, stray);
  }

  /** Reads the declared center of mass or derives it from primitive solids. */
  export function centerOfMass(
    model: IAutoMovieModel,
  ): IAutoMovieVector3 | null {
    /*
     * The model's center of mass: its declared IAutoMovieBody.centerOfMass
     * when given, else the volume-weighted centroid derived from geometry
     * (deriveCenterOfMass). `null` when neither is available (no body and no
     * primitive volume to weigh). The single entry point support/balance checks use
     * so an explicit COM (a weighted base) always wins over the geometric one.
     */
    return model.body?.centerOfMass ?? AutoMovieEnginePhysics.deriveCenterOfMass(model);
  }

  /** Derives a model's volume-weighted center of mass from primitive solids. */
  export function deriveCenterOfMass(
    model: IAutoMovieModel,
  ): IAutoMovieVector3 | null {
    /*
     * Volume-weighted center of mass of a model's primitive geometry, in the
     * model's local frame: the fallback the engine uses when
     * IAutoMovieBody.centerOfMass is left `null`.
     *
     * Uniform density is assumed: each primitive part contributes its analytic
     * solid volume (scaled by its part transform) at its transformed centroid.
     * Attached parts are carried by their bone's neutral model-frame transform.
     * Skeleton rest scale is omitted consistently with the engine's pose FK. Mesh
     * parts and zero-volume primitives (a plane, or a non-positive scale)
     * contribute nothing. Returns `null` when the model has no primitive volume to
     * weigh (a mesh-only or all-degenerate model), which is the caller's signal
     * that `centerOfMass` must be declared explicitly.
     */
    let total: number = 0;
    let weighted: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const bones: readonly IPhysicalRestBone[] =
      AutoMovieEnginePhysics.physicalModelRestTransforms(model);
    for (const part of model.parts) {
      if (part.geometry.type !== "primitive") continue;
      const transform: IAutoMovieTransform = part.transform ?? IDENTITY;
      const volume: number =
        AutoMovieEnginePhysics.primitiveVolume(part.geometry.shape) * scaleVolume(transform);
      if (volume <= 0) continue;
      let centroid: IAutoMovieVector3 = applyTransform(
        transform,
        AutoMovieEnginePhysics.primitiveCentroid(part.geometry.shape),
      );
      if (part.attachedBone !== null && part.attachedBone !== undefined) {
        const bone: IAutoMovieRigidTransform | undefined = bones.find(
          (rest: IPhysicalRestBone): boolean => rest.bone === part.attachedBone,
        )?.neutral;
        if (!bone)
          throw new Error(
            `Center of mass references missing bone ${part.attachedBone}`,
          );
        centroid = AutoMovieEngineVector3.add(
          bone.position,
          AutoMovieEngineQuaternion.rotateVector(bone.rotation, centroid),
        );
      }
      weighted = AutoMovieEngineVector3.add(
        weighted,
        AutoMovieEngineVector3.scale(centroid, volume),
      );
      total += volume;
    }
    return total > 0 ? AutoMovieEngineVector3.scale(weighted, 1 / total) : null;
  }

  /** Combines rigid-part mass and inertia properties in one frame. */
  export function combineMassProperties(
    parts: readonly IAutoMovieCombinePhysicalMassProperties.IPart[],
  ): IAutoMovieCombinePhysicalMassProperties.IPart {
    /*
     * Combine rotated inertia tensors using the parallel-axis theorem. A
     * dimensionless Jacobi solve (`physicalPrincipalAxes`) preserves relative
     * precision across SI scales. Refuse nonpositive computed principal moments;
     * component admission does not promise arbitrary-precision arithmetic.
     * Parameter parts: Rigid parts in one common frame, with positive finite SI masses
     * and principal moments, finite centres and unit principal rotations within
     * 1e-6 of unit length.
     * Returns: Fresh aggregate mass properties in that same frame; moments are
     * ascending.
     * When parts are empty or invalid, or aggregate arithmetic
     * produces nonpositive principal moments.
     */
    if (!parts.length)
      throw new Error("Mass properties require at least one component");
    for (const part of parts) {
      if (
        part.mass <= 0 ||
        !positiveMoments(part.inertia) ||
        Math.abs(
          Math.hypot(
            part.inertiaRotation.x,
            part.inertiaRotation.y,
            part.inertiaRotation.z,
            part.inertiaRotation.w,
          ) - 1,
        ) > 1e-6
      )
        throw new Error("Invalid component mass properties");
    }
    let mass: number = 0;
    for (const part of parts) mass += part.mass;

    // Normalize positive weights before multiplying positions: a finite mean
    // need not have a representable unnormalized mass-times-position numerator.
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (const part of parts) {
      const weight: number = part.mass / mass;
      x += part.centerOfMass.x * weight;
      y += part.centerOfMass.y * weight;
      z += part.centerOfMass.z * weight;
    }
    const centerOfMass: IAutoMovieVector3 = { x, y, z };
    const tensor: number[][] =
      AutoMovieEnginePhysicalInertiaTensor.prepareCompute(parts)(
        parts,
        centerOfMass,
      );
    const axes3: IAutoMoviePrincipalTensorFrame = AutoMovieEnginePhysics.physicalPrincipalAxes(
      tensor,
    );
    const inertia: IAutoMovieVector3 = axes3.moments;
    const inertiaRotation: IAutoMovieQuaternion = axes3.rotation;
    if (!positiveMoments(inertia))
      throw new Error("Invalid computed aggregate principal frame");
    return { mass, centerOfMass, inertia, inertiaRotation };
  }

  /** Returns a primitive's geometric centroid in its local frame. */
  export function primitiveCentroid(
    shape: IAutoMoviePrimitiveShape,
  ): IAutoMovieVector3 {
    /*
     * Centroid of a primitive in its own local frame (meters).
     *
     * Only the cone is asymmetric along its axis: a solid cone's centroid sits a
     * quarter of its height from the base toward the apex. The engine tessellates a
     * cone with its wide base at `+Y` and apex at `-Y`, so that centroid is at
     * `+height/4`. Every other primitive is centered on its origin.
     */
    if (shape.type === "cone") return { x: 0, y: shape.height / 4, z: 0 };
    return { x: 0, y: 0, z: 0 };
  }

  /** Returns the analytic solid volume of a primitive in cubic metres. */
  export function primitiveVolume(shape: IAutoMoviePrimitiveShape): number {
    /*
     * Analytic solid volume of a primitive, in cubic meters.
     *
     * These are the true solid volumes (a cone is `1/3 π r² h`, a capsule is a
     * cylinder plus a full sphere), not the render tessellation's approximations.
     * The physics layer weighs real shapes. A `plane` is a degenerate solid and
     * contributes no volume.
     */
    switch (shape.type) {
      case "box":
        return shape.width * shape.height * shape.depth;
      case "plane":
        return 0;
      case "sphere":
        return (4 / 3) * Math.PI * shape.radius ** 3;
      case "cylinder":
        return Math.PI * shape.radius ** 2 * shape.height;
      case "cone":
        return (1 / 3) * Math.PI * shape.radius ** 2 * shape.height;
      case "capsule":
        return (
          Math.PI * shape.radius ** 2 * shape.height +
          (4 / 3) * Math.PI * shape.radius ** 3
        );
    }
  }

  /** Computes the volume, centroid and principal inertia of a convex hull. */
  export function hullFacesMass(
    hull: IAutoMoviePhysicalHullFaces.IHull,
  ): IAutoMoviePhysicalHullMass.IResult {
    /*
     * The volume, centroid and principal inertia of the uniform solid convex hull
     * of a point set.
     *
     * Each face is fanned into triangles and each triangle joined to the hull's
     * mean vertex, so the solid is a sum of tetrahedra. A tetrahedron's volume and
     * centroid are closed forms, and its second moments are exact under the
     * quadrature that weighs each vertex by a twentieth of the volume and the
     * centroid by four fifths. The summed second moments move to the centroid by
     * the parallel-axis theorem and are diagonalized by `physicalPrincipalAxes`.
     * Parameter hull: The hull, built once with its shape, spanning a volume.
     * Returns: The volume in cubic metres, the centroid in the points' frame, and
     * the principal moments per unit mass (square metres, ascending) with the
     * rotation from the principal frame to the points' frame.
     * When the points span no volume.
     */
    const axes: ("x" | "y" | "z")[] = ["x", "y", "z"];
    let volume: number = 0;
    let moment: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const second: number[][] = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    for (const face of hull.faces)
      for (let index: number = 1; index + 1 < face.loop.length; index++) {
        const a: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          face.loop[0]!,
          hull.centre,
        );
        const b: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          face.loop[index]!,
          hull.centre,
        );
        const c: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          face.loop[index + 1]!,
          hull.centre,
        );
        const v: number =
          AutoMovieEngineVector3.dot(a, AutoMovieEngineVector3.cross(b, c)) / 6;
        const s: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(a, b),
          c,
        );
        volume += v;
        moment = AutoMovieEngineVector3.add(
          moment,
          AutoMovieEngineVector3.scale(s, v / 4),
        );
        for (let row: number = 0; row < 3; row++)
          for (let column: number = 0; column < 3; column++)
            second[row]![column]! +=
              (v / 20) *
              (a[axes[row]!] * a[axes[column]!] +
                b[axes[row]!] * b[axes[column]!] +
                c[axes[row]!] * c[axes[column]!] +
                s[axes[row]!] * s[axes[column]!]);
      }
    if (volume <= 0) throw new Error("A hull must span a volume");
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      moment,
      1 / volume,
    );
    // Second moments about the centroid per unit mass, then the inertia tensor
    // as their trace on the diagonal less the moments themselves.
    for (let row: number = 0; row < 3; row++)
      for (let column: number = 0; column < 3; column++)
        second[row]![column] =
          second[row]![column]! / volume -
          offset[axes[row]!] * offset[axes[column]!];
    const trace: number = second[0]![0]! + second[1]![1]! + second[2]![2]!;
    const tensor: number[][] = second.map(
      (line: number[], row: number): number[] =>
        line.map(
          (value: number, column: number): number =>
            (row === column ? trace : 0) - value,
        ),
    );
    const principal: IAutoMoviePrincipalTensorFrame =
      AutoMovieEnginePhysics.physicalPrincipalAxes(tensor);
    return {
      volume,
      centerOfMass: AutoMovieEngineVector3.add(hull.centre, offset),
      inertia: principal.moments,
      inertiaRotation: principal.rotation,
    };
  }

  /** Builds a convex hull from points and computes its mass properties. */
  export function hullMass(
    points: readonly IAutoMovieVector3[],
  ): IAutoMoviePhysicalHullMass.IResult {
    /*
     * The volume, centroid and principal inertia of the uniform solid convex hull
     * of a point set, searching its hull afresh (see `physicalHullFacesMass`).
     * Parameter points: Shape-local points, metres, spanning a volume.
     * Returns: The volume in cubic metres, the centroid in the points' frame, and
     * the principal moments per unit mass (square metres, ascending) with the
     * rotation from the principal frame to the points' frame.
     * When the points span no volume.
     */
    return AutoMovieEnginePhysics.hullFacesMass(
      AutoMovieEnginePhysicalHullFaces.build(points),
    );
  }

  /** Computes signed distance and witnesses between two convex shapes. */
  export function prepareShapePairContact(
    shapeA: IAutoMoviePhysicalShape,
    shapeB: IAutoMoviePhysicalShape,
  ): (
    poseA: IAutoMovieRigidTransform,
    poseB: IAutoMovieRigidTransform,
  ) => IAutoMoviePhysicalShapePairContact {
    if (round(shapeA) && round(shapeB)) {
      const a = prepareRoundContact(shapeA);
      const b = prepareRoundContact(shapeB);
      return (poseA, poseB) => readRoundPair(a, b, poseA, poseB);
    }
    const a: IShapeContact = prepareContactShape(shapeA, true);
    const b: IShapeContact = prepareContactShape(shapeB, true);
    return (poseA, poseB) => readShapePairContact(a, b, poseA, poseB);
  }

  /** The shape's fixed geometry for convex pair contact readings. */
  export function prepareShapeContact(
    source: IAutoMoviePhysicalShape,
  ): IShapeContact {
    return prepareContactShape(source, false);
  }

  /** Signed contact of two prepared shapes at their current parent poses. */
  export function readShapePairContact(
    a: IShapeContact,
    b: IShapeContact,
    poseA: IAutoMovieRigidTransform,
    poseB: IAutoMovieRigidTransform,
    placedBounds?: readonly [
      IAutoMoviePhysicalShapeBounds.IResult,
      IAutoMoviePhysicalShapeBounds.IResult,
    ],
  ): IAutoMoviePhysicalShapePairContact {
    if (a.round !== null && b.round !== null)
      return readRoundPair(a.round, b.round, poseA, poseB);
    const radiusA: number = a.radius;
    const radiusB: number = b.radius;
    /*
     * The contact between two convex colliders: their signed distance, the unit
     * normal from the first toward the second and each one's surface witness.
     *
     * A sphere is its centre and a capsule its axis segment, each swept by a ball
     * of its radius, so two round shapes are closed form at every depth: their
     * Minkowski difference is the difference of their cores (a point, a segment or
     * a parallelogram, all flat or lower) swept by a ball of the summed radius,
     * whose nearest boundary point to the origin lies the summed radius beyond the
     * cores' closest points (`closestPointsBetweenSegments`). The signed distance
     * is the cores' distance less both radii, and the normal runs between the
     * cores' closest points.
     *
     * Otherwise two convex solids come nearest on a vertex or an edge of one of
     * them, or on the axis of a round one (Ericson, "Real-Time Collision
     * Detection", 2005, ch. 5 and 9), so the contact is the least, over both
     * shapes' wire frames (`physicalShapePairDistanceWires`), of the wire's signed
     * distance to the other solid (`physicalShapeNearest`) less the wire's radius.
     * The witness on the other solid is its nearest surface point; the witness on
     * the wire's own shape lies one radius from the wire toward it. Overlapping, a
     * wire whose core lies inside the other solid bounds the depth only from
     * below, so the depth, direction and witnesses are the Expanding Polytope
     * Algorithm's (`physicalShapePenetration`) on the two cores, a round shape's
     * point or segment in place of its body, with the round radius added back
     * along the normal: the difference of a polytope and a swept core is the
     * polytope difference swept by the ball, so this is exact, and EPA sees only
     * polytopes, on which its tolerance is reached. A round wire whose core stays
     * outside keeps the exact core distance less its radius.
     * Parameter poseA: The first shape's parent pose, world metres.
     * Parameter shapeA: The first shape.
     * Parameter poseB: The second shape's parent pose, world metres.
     * Parameter shapeB: The second shape.
     * Returns: The contact, world metres.
     */
    let best: IAutoMoviePhysicalShapePairContact | null = null;
    let core: number = Infinity;
    let frameA: IPhysicalShapeFrame | undefined;
    let frameB: IPhysicalShapeFrame | undefined;
    for (const first of [true, false]) {
      const {
        frame,
        wires,
        [CONTACT_BOX_CORNERS]: localCorners,
        [CONTACT_SUPPORT_FRAME]: shareFrame,
      }: IShapeContact = first ? a : b;
      const { bounds: boundsAt, nearest }: IShapeContact = first ? b : a;
      const nearestAt: ShapeNearestAt | undefined = nearest[SHAPE_NEAREST_AT];
      const pose: IAutoMovieRigidTransform = first ? poseA : poseB;
      const otherPose: IAutoMovieRigidTransform = first ? poseB : poseA;
      const placed: IPhysicalShapeFrame = frame(pose);
      const { centre, rotation }: IPhysicalShapeFrame = placed;
      if (shareFrame === true) {
        if (first) frameA = placed;
        else frameB = placed;
      }
      let bounds: IAutoMoviePhysicalShapeBounds.IResult | undefined =
        placedBounds?.[first ? 1 : 0];
      let readNearest: ReturnType<ShapeNearestAt> | undefined;
      const corners: IAutoMovieVector3[] | undefined = localCorners?.map(place);
      let edge: number = 0;
      for (const [a, b] of wires.segments) {
        let from: IAutoMovieVector3;
        let to: IAutoMovieVector3;
        if (corners === undefined) {
          from = place(a);
          to = a === b ? from : place(b);
        } else {
          const [i, j] =
            physicalBoxEdges[edge++]!;
          from = corners[i]!;
          to = corners[j]!;
        }

        // A wire whose box lies no nearer the other shape's bounds than the
        // best contact found would be passed over below, so it is not read
        // (FCL's distance broad phase, `segmentBoxBound`); the wires keep
        // their order, so the contact is the same to the bit.
        if (best !== null) {
          if (bounds === undefined) bounds = boundsAt(otherPose);
          if (segmentBoxBound(bounds, from, to) - wires.radius >= best.distance)
            continue;
        }
        // Every wire in this pass reads the same target pose. Bind it only
        // when the first wire needs an exact witness.
        const near: IAutoMoviePhysicalShapeNearest.IResult =
          nearestAt === undefined
            ? nearest(otherPose, from, to)
            : (readNearest ??= nearestAt(otherPose))(from, to);
        const distance: number = near.distance - wires.radius;
        if (best !== null && distance >= best.distance) continue;

        // The other shape's outward normal points at this wire's shape.
        const own: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          near.at,
          AutoMovieEngineVector3.scale(near.normal, wires.radius),
        );
        core = near.distance;
        best = first
          ? {
              distance,
              normal: AutoMovieEngineVector3.scale(near.normal, -1),
              pointA: own,
              pointB: near.point,
            }
          : { distance, normal: near.normal, pointA: near.point, pointB: own };
      }

      function place(local: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineQuaternion.rotateVector(rotation, local),
        );
      }
    }

    // A wire inside the other solid gives only a lower bound on the depth:
    // the depth is then the cores' Minkowski difference's, by EPA, widened by
    // the round shape's radius.
    if (core <= 0) {
      const deep: IPhysicalShapePenetration | null =
        physicalShapePenetration(
          a.support(
            frameA === undefined
              ? a.place(poseA)
              : placePhysicalShapeSupportFrame(
                  frameA.rotation,
                  frameA.centre,
                ),
          ),
          b.support(
            frameB === undefined
              ? b.place(poseB)
              : placePhysicalShapeSupportFrame(
                  frameB.rotation,
                  frameB.centre,
                ),
          ),
        );
      if (deep !== null) {
        return {
          distance: -(deep.depth + radiusA + radiusB),
          normal: deep.normal,
          pointA: AutoMovieEngineVector3.addScaled(
            deep.pointA,
            deep.normal,
            radiusA,
          ),
          pointB: AutoMovieEngineVector3.addScaled(
            deep.pointB,
            deep.normal,
            -radiusB,
          ),
        };
      }
    }
    return best!;
  }

  /**
   * Projects the support shapes of one limb onto the floor plane.
   *
   * Poses come from a lookup callback, a list of the profile's segment
   * bodies or fixed world transforms by bone.
   */
  export function prepareSupportFootprint(
    profile: IAutoMoviePhysicalProfile,
    limb: IAutoMovieFootfallPattern["limbs"][number],
    floor: number,
  ): (
    poses: AutoMovieEnginePhysicalBalanceTypes.PoseSource,
  ) => IAutoMovieVector3[] {
    const footprint: ReturnType<typeof preparePhysicalSupportFootprint> =
      preparePhysicalSupportFootprint(profile, limb, floor);
    const lookup = preparePhysicalSupportFootprint.prepareLookup(profile);
    return (
      poses: AutoMovieEnginePhysicalBalanceTypes.PoseSource,
    ): IAutoMovieVector3[] =>
      footprint(lookup(poses));
  }

  /**
   * Admit geometry and observed frames without borrowing the native mass/tree
   * contract. Every collider still has a solid shape, material, local frame and
   * known joint carriers.
   */
  export function admitMotionGeometry(geometry: IAutoMovieMotionGeometry): void {
    /*
     * Admit geometry and observed frames without borrowing the native mass/tree
     * contract. Every collider still has a solid shape, material, local frame and
     * known joint carriers.
     */
    function name(value: string): boolean {
      return value.trim().length > 0;
    }
    function positive(value: number): boolean {
      return value > 0;
    }
    function nonnegative(value: number): boolean {
      return value >= 0;
    }
    function transform(value: IAutoMovieRigidTransform): boolean {
      return (
        Math.abs(
          Math.hypot(
            value.rotation.x,
            value.rotation.y,
            value.rotation.z,
            value.rotation.w,
          ) - 1,
        ) <= 1e-6
      );
    }
    if (!geometry.segments.length)
      throw new Error("Invalid motion geometry population");
    for (const [index, material] of geometry.materials.entries()) {
      if (
        !name(material.id) ||
        geometry.materials
          .slice(0, index)
          .some((earlier): boolean => earlier.id === material.id) ||
        !nonnegative(material.compliance) ||
        (material.maximumCompression !== undefined &&
          !positive(material.maximumCompression)) ||
        (material.compliance > 0 && !positive(material.maximumCompression!))
      )
        throw new Error("Invalid motion geometry material");

    }
    const bones: string[] = [];
    for (const segment of geometry.segments) {
      if (
        !name(segment.bone) ||
        bones.includes(segment.bone) ||
        !segment.shapes.length
      )
        throw new Error("Invalid motion geometry carrier");
      bones.push(segment.bone);
      for (const [at, shape] of segment.shapes.entries()) {
        const material:
          | IAutoMovieMotionGeometry["materials"][number]
          | undefined = geometry.materials.find(
            (candidate): boolean => candidate.id === shape.material,
          );
        if (
          !name(shape.id) ||
          segment.shapes
            .slice(0, at)
            .some((earlier): boolean => earlier.id === shape.id) ||
          !material ||
          !transform(shape.transform)
        )
          throw new Error("Invalid motion geometry shape reference or frame");

        let radius: number;
        if (shape.kind === "box") {
          if (
            ![
              shape.halfExtents.x,
              shape.halfExtents.y,
              shape.halfExtents.z,
            ].every(positive)
          )
            throw new Error("Invalid motion geometry box");
          radius = Math.min(
            shape.halfExtents.x,
            shape.halfExtents.y,
            shape.halfExtents.z,
          );
        } else if (shape.kind === "sphere" || shape.kind === "capsule") {
          if (
            !positive(shape.radius) ||
            (shape.kind === "capsule" && !nonnegative(shape.halfLength))
          )
            throw new Error("Invalid motion geometry round shape");
          radius = shape.radius;
        } else {
          if (shape.points.length < 4)
            throw new Error("Invalid motion geometry hull");
          const hull: IAutoMoviePhysicalHullFaces.IHull =
            AutoMovieEnginePhysics.physicalShapeHull(shape);
          // Convex by contract: the points span a volume and none lies inside.
          if (hull.faces.length < 4 || hull.buried > hull.tolerance)
            throw new Error("Invalid motion geometry hull");
          radius = hull.depth;
        }
        if (material.compliance > 0 && material.maximumCompression! >= radius)
          throw new Error("Invalid motion geometry rigid core");
      }
    }
    for (const [index, joint] of geometry.joints.entries()) {
      if (
        !name(joint.id) ||
        geometry.joints
          .slice(0, index)
          .some((earlier): boolean => earlier.id === joint.id) ||
        !bones.includes(joint.parent) ||
        !bones.includes(joint.child) ||
        joint.parent === joint.child ||
        !transform(joint.parentFrame) ||
        !transform(joint.childFrame)
      )
        throw new Error("Invalid motion geometry joint carrier or frame");
      for (const [at, axis] of joint.axes.entries()) {
        if (
          joint.axes
            .slice(0, at)
            .some((earlier): boolean => earlier.axis === axis.axis) ||
          axis.minimum < -Math.PI ||
          axis.maximum > Math.PI ||
          axis.minimum > axis.maximum
        )
          throw new Error("Invalid motion geometry joint axis");
      }
    }
    for (const witness of geometry.witnesses ?? []) {
      if (!name(witness) || bones.includes(witness))
        throw new Error("Invalid motion geometry witness");
      bones.push(witness);
    }
  }

  /**
   * A profile whose hull shapes each carry their hull, built once here so that
   * every later query reads it.
   *
   * @param profile A profile, possibly stored without its derived hulls.
   * @returns A copy whose hull shapes carry a hull, the others unchanged.
   */
  export function attachPhysicalProfileHulls(
    profile: IAutoMoviePhysicalProfile,
  ): IAutoMoviePhysicalProfile {
    /*
     * A profile whose hull shapes each carry their hull, built once here so that
     * every later query reads it.
     * Parameter profile: A profile, possibly stored without its derived hulls.
     * Returns: A copy whose hull shapes carry a hull, the others unchanged.
     */
    return {
      ...profile,
      segments: profile.segments.map(
        (segment: IAutoMoviePhysicalSegment): IAutoMoviePhysicalSegment => ({
          ...segment,
          shapes: segment.shapes.map(
            (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape =>
              shape.kind === "hull" && shape.hull === undefined
                ? {
                    ...shape,
                    hull: AutoMovieEnginePhysicalHullFaces.build(shape.points),
                  }
                : shape,
          ),
        }),
      ),
    };
  }

  /**
   * Build a physical provider from primitive parts, density and explicit joint
   * declarations. Imported geometry requires a caller-supplied segment
   * override. Non-box primitives use conservative box colliders unless
   * spherical/capsular scale is uniform. Mass is analytic volume times density.
   * Spheres use solid sphere inertia; other primitives use their bounding-box
   * inertia approximation. Aggregation uses the parallel-axis theorem.
   * Overrides replace entire segments.
   */
  export function derivePhysicalProfile(
    model: IAutoMovieModel,
    options: IAutoMovieDerivePhysicalProfile.IOptions,
  ): IAutoMoviePhysicalProfile {
    /*
     * Build a physical provider from primitive parts, density and explicit joint
     * declarations. Imported geometry requires a caller-supplied segment override.
     * Non-box primitives use conservative box colliders unless spherical/capsular
     * scale is uniform. Mass is analytic volume times density. Spheres use solid
     * sphere inertia; other primitives use their bounding-box inertia
     * approximation. Aggregation uses the parallel-axis theorem. Overrides replace
     * entire segments.
     */
    const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const unit: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
    const rests: readonly IPhysicalRestBone[] = model.skeleton
      ? AutoMovieEnginePhysics.physicalModelRestTransforms(model)
      : [
          {
            bone: "root",
            parent: null,
            neutral: { position: zero, rotation: identity },
          },
        ];
    const root: string = rests.find(
      (rest: IPhysicalRestBone): boolean => rest.parent === null,
    )!.bone;

    const segments: IAutoMoviePhysicalSegment[] = [];
    for (const { bone, neutral } of rests) {
      const override: IAutoMoviePhysicalSegment | undefined =
        options.overrides?.[bone];
      if (override) {
        if (override.bone !== bone)
          throw new Error(`Physical override bone must remain ${bone}`);
        segments.push(structuredClone(override));
        continue;
      }
      const parts: IAutoMovieModel["parts"] = model.parts.filter(
        (part: IAutoMovieModel["parts"][number]): boolean =>
          (part.attachedBone ?? root) === bone,
      );
      const shapes: IAutoMoviePhysicalShape[] = [];
      const unboundInverse: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.inverse(neutral.rotation);
      const values: IDerivePhysicalProfileValue[] = [];
      for (const part of parts) {
        if (part.geometry.type !== "primitive")
          throw new Error(
            `Physical provider needs explicit collision/mass override for ${bone}/${part.id}`,
          );
        const shape: typeof part.geometry.shape = part.geometry.shape;
        const density: number =
          options.densities[part.material ?? ""] ?? options.density;
        if (density <= 0)
          throw new Error(`Physical density must be positive for ${part.id}`);
        const scale: IAutoMovieVector3 = part.transform?.scale ?? unit;
        let rotation: IAutoMovieQuaternion = part.transform?.rotation ?? identity;
        let position: IAutoMovieVector3 = part.transform?.translation ?? zero;
        if (model.skeleton && !part.attachedBone) {
          position = AutoMovieEngineQuaternion.rotateVector(
            unboundInverse,
            AutoMovieEngineVector3.subtract(position, neutral.position),
          );
          rotation = AutoMovieEngineQuaternion.multiply(unboundInverse, rotation);
        }
        const mass: number =
          AutoMovieEnginePhysics.primitiveVolume(shape) * scale.x * scale.y * scale.z * density;
        if (mass <= 0)
          throw new Error(
            `Physical provider requires a solid positive-volume part: ${part.id}`,
          );
        const centroid: IAutoMovieVector3 = AutoMovieEnginePhysics.primitiveCentroid(
          shape,
        );
        const center: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          rotation,
          {
            x: centroid.x * scale.x,
            y: centroid.y * scale.y,
            z: centroid.z * scale.z,
          },
        );
        center.x = position.x + center.x;
        center.y = position.y + center.y;
        center.z = position.z + center.z;
        const radius: number =
          shape.type === "sphere" ||
          shape.type === "capsule" ||
          shape.type === "cylinder" ||
          shape.type === "cone"
            ? shape.radius
            : 0;
        const extent: IAutoMovieVector3 =
          shape.type === "box"
            ? {
                x: (shape.width * scale.x) / 2,
                y: (shape.height * scale.y) / 2,
                z: (shape.depth * scale.z) / 2,
              }
            : {
                x: radius * scale.x,
                y:
                  (shape.type === "sphere"
                    ? radius
                    : shape.type === "capsule"
                      ? shape.height / 2 + radius
                      : shape.type === "plane"
                        ? 0
                        : shape.height / 2) * scale.y,
                z: radius * scale.z,
              };
        const collider: IAutoMoviePhysicalShape =
          shape.type === "sphere" && scale.x === scale.y && scale.y === scale.z
            ? {
                id: part.id,
                kind: "sphere",
                radius: radius * scale.x,
                material: options.material,
                transform: { position, rotation },
              }
            : shape.type === "capsule" &&
                scale.x === scale.y &&
                scale.y === scale.z
              ? {
                  id: part.id,
                  kind: "capsule",
                  radius: radius * scale.x,
                  halfLength: (shape.height * scale.y) / 2,
                  material: options.material,
                  transform: { position, rotation },
                }
              : {
                  id: part.id,
                  kind: "box",
                  halfExtents: extent,
                  material: options.material,
                  transform: { position, rotation },
                };
        values.push({ mass, center, extent, rotation, shape: collider });
        shapes.push(collider);
      }
      if (values.length === 0)
        throw new Error(
          `Physical provider needs an explicit positive-mass override for empty bone ${bone}`,
        );
      const aggregate: IAutoMovieCombinePhysicalMassProperties.IPart =
        AutoMovieEnginePhysics.combineMassProperties(
          values.map(
            (
              value: (typeof values)[number],
            ): IAutoMovieCombinePhysicalMassProperties.IPart => {
              let inertia: IAutoMovieVector3;
              if (value.shape.kind === "sphere") {
                const moment: number = 0.4 * value.mass * value.shape.radius ** 2;
                inertia = { x: moment, y: moment, z: moment };
              } else {
                // A capsule and a box both use the box of their extent; this
                // provider derives no hull. These owned extents stay unchanged.
                const x2: number = value.extent.x ** 2;
                const y2: number = value.extent.y ** 2;
                const z2: number = value.extent.z ** 2;
                inertia = {
                  x: (value.mass * (y2 + z2)) / 3,
                  y: (value.mass * (x2 + z2)) / 3,
                  z: (value.mass * (x2 + y2)) / 3,
                };
              }
              return {
                mass: value.mass,
                centerOfMass: value.center,
                inertia,
                inertiaRotation: value.rotation,
              };
            },
          ),
        );
      segments.push({
        bone,
        neutral,
        ...aggregate,
        shapes,
      });
    }
    const mass: number = segments.reduce(
      (sum: number, segment: IAutoMoviePhysicalSegment): number =>
        sum + segment.mass,
      0,
    );
    let centerX: number = 0;
    let centerY: number = 0;
    let centerZ: number = 0;
    for (const segment of segments) {
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        segment.neutral.rotation,
        segment.centerOfMass,
      );
      centerX += (segment.neutral.position.x + local.x) * segment.mass;
      centerY += (segment.neutral.position.y + local.y) * segment.mass;
      centerZ += (segment.neutral.position.z + local.z) * segment.mass;
    }
    const inverseMass: number = 1 / mass;
    const centerOfMass: IAutoMovieVector3 = {
      x: centerX * inverseMass,
      y: centerY * inverseMass,
      z: centerZ * inverseMass,
    };
    if (model.body && Math.abs(model.body.mass - mass) > 1e-8 * Math.max(1, mass))
      throw new Error(
        "Model body.mass and derived articulated profile disagree; choose density or overrides consistently",
      );
    if (
      model.body?.centerOfMass &&
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(model.body.centerOfMass, centerOfMass),
      ) > 1e-8
    )
      throw new Error(
        "Model body.centerOfMass and articulated segment totals disagree; provide consistent segment overrides",
      );
    if (!options.joints && model.skeleton && !options.actuator)
      throw new Error(
        "A model profile needs explicit joints or explicit actuator assumptions for its rig",
      );
    const joints: IAutoMoviePhysicalJoint[] =
      options.joints ??
      (model.skeleton
        ? AutoMovieEnginePhysics.derivePhysicalModelJoints(model, segments, options.actuator!)
        : []);
    const profile: IAutoMoviePhysicalProfile = {
      id: model.id,
      mass,
      centerOfMass,
      segments,
      joints: structuredClone(joints),
      materials: structuredClone(options.materials),
      provenance: options.provenance,
    };
    const errors: string[] = AutoMovieEnginePhysics.validatePhysicalProfile(
      profile,
    );
    if (errors.length)
      throw new Error(`Derived physical profile: ${errors.join(", ")}`);
    return profile;
  }

  /**
   * Collect every range, reference, mass and tree defect before simulation.
   * This gate never repairs inputs. Mass/centre comparisons allow 1e-8 relative
   * floating-point accumulation; length is in metres. Reference searches and
   * ancestor walks can be quadratic in the declared segment/joint population.
   */
  export function validatePhysicalProfile(
    profile: IAutoMoviePhysicalProfile,
  ): string[] {
    /*
     * Collect every range, reference, mass and tree defect before simulation. This
     * gate never repairs inputs. Mass/centre comparisons allow 1e-8 relative
     * floating-point accumulation; length is in metres. Reference searches and
     * ancestor walks can be quadratic in the declared segment/joint population.
     */
    const errors: string[] = [];
    function fail(ok: boolean, path: string): string[] {
      return ok ? [] : [path];
    }
    function rotation(q: IAutoMovieQuaternion): boolean {
      return Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) <= 1e-6;
    }
    function transform(t: IAutoMovieRigidTransform, path: string): string[] {
      return fail(rotation(t.rotation), `${path}.rotation`);
    }
    errors.push(...fail(profile.id.trim().length > 0, "id"));
    errors.push(...fail(profile.mass > 0, "mass"));
    errors.push(...fail(profile.provenance.trim().length > 0, "provenance"));
    errors.push(...fail(profile.segments.length > 0, "segments"));
    for (const [i, material] of profile.materials.entries()) {
      const path: string = `materials[${i}]`;
      errors.push(...fail(
        material.id.trim().length > 0 &&
          !profile.materials
            .slice(0, i)
            .some((earlier): boolean => earlier.id === material.id),
        `${path}.id`,
      ));

      errors.push(
        ...fail(material.friction >= 0 && material.friction <= 1, `${path}.friction`),
      );
      errors.push(...fail(
        material.restitution >= 0 && material.restitution <= 1,
        `${path}.restitution`,
      ));
      errors.push(...fail(material.compliance >= 0, `${path}.compliance`));
      errors.push(...fail(
        material.compliance === 0 || material.maximumCompression! > 0,
        `${path}.maximumCompression`,
      ));
      errors.push(...fail(material.damping >= 0, `${path}.damping`));
    }
    const bones: string[] = [];
    let mass: number = 0;
    let moment: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const [i, segment] of profile.segments.entries()) {
      const path: string = `segments[${i}]`;
      errors.push(...fail(
        segment.bone.trim().length > 0 && !bones.includes(segment.bone),
        `${path}.bone`,
      ));
      if (!bones.includes(segment.bone)) bones.push(segment.bone);
      errors.push(...fail(segment.mass > 0, `${path}.mass`));
      errors.push(
        ...fail(rotation(segment.inertiaRotation), `${path}.inertiaRotation`),
      );
      const inertia: IAutoMovieVector3 = segment.inertia;
      errors.push(...fail(
        inertia.x > 0 &&
          inertia.y > 0 &&
          inertia.z > 0 &&
          inertia.x <= inertia.y + inertia.z &&
          inertia.y <= inertia.x + inertia.z &&
          inertia.z <= inertia.x + inertia.y,
        `${path}.inertia`,
      ));
      errors.push(...transform(segment.neutral, `${path}.neutral`));
      errors.push(...fail(segment.shapes.length > 0, `${path}.shapes`));
      const shapes: string[] = [];
      // The simulation-only colliders are admitted as the shapes are, their
      // ids unique across both lists.
      const lists: IShapeList[] = [
        { key: "shapes", shapes: segment.shapes },
        { key: "contactShapes", shapes: segment.contactShapes ?? [] },
      ];
      for (const list of lists)
        for (const [j, shape] of list.shapes.entries()) {
          const location: string = `${path}.${list.key}[${j}]`;
          errors.push(...fail(
            shape.id.trim().length > 0 && !shapes.includes(shape.id),
            `${location}.id`,
          ));
          shapes.push(shape.id);
          errors.push(...fail(
            profile.materials.some(
              (material): boolean => material.id === shape.material,
            ),
             `${location}.material`));
          errors.push(...transform(shape.transform, `${location}.transform`));
          let hull: IAutoMoviePhysicalHullFaces.IHull | null = null;
          if (shape.kind === "box")
            errors.push(...fail(
              shape.halfExtents.x > 0 &&
                shape.halfExtents.y > 0 &&
                shape.halfExtents.z > 0,
              `${location}.halfExtents`,
            ));
          else if (shape.kind === "sphere" || shape.kind === "capsule") {
            errors.push(...fail(shape.radius > 0, `${location}.radius`));
            if (shape.kind === "capsule")
              errors.push(...fail(shape.halfLength >= 0, `${location}.halfLength`));
          } else {
            // Convex by contract: the points span a volume and none lies inside.
            hull = shape.points.length >= 4 ? AutoMovieEnginePhysics.physicalShapeHull(shape) : null;
            errors.push(...fail(
              hull !== null &&
                hull.faces.length >= 4 &&
                hull.buried <= hull.tolerance,
              `${location}.points`,
            ));
          }
          const material: IAutoMoviePhysicalMaterial | undefined =
            profile.materials.find(
              (candidate: IAutoMoviePhysicalMaterial): boolean =>
                candidate.id === shape.material,
            );
          if (material && material.compliance > 0)
            errors.push(...fail(
              shape.kind === "box"
                ? material.maximumCompression! <
                    Math.min(
                      shape.halfExtents.x,
                      shape.halfExtents.y,
                      shape.halfExtents.z,
                    )
                : shape.kind === "hull"
                  ? hull !== null && hull.depth > material.maximumCompression!
                  : shape.radius > material.maximumCompression!,
              `${location}.rigidCore`,
            ));
        }
      mass += segment.mass;
      moment = AutoMovieEngineVector3.add(
        moment,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            segment.neutral.position,
            AutoMovieEngineQuaternion.rotateVector(
              segment.neutral.rotation,
              segment.centerOfMass,
            ),
          ),
          segment.mass,
        ),
      );
    }
    errors.push(...fail(
      Math.abs(mass - profile.mass) <= 1e-8 * Math.max(1, profile.mass),
      "mass: segment sum",
    ));
    const exclusions: string[] = [];
    for (const [index, exclusion] of (
      profile.collisionExclusions ?? []
    ).entries()) {
      const key: string = JSON.stringify(
        [exclusion.a, exclusion.b].sort((a: string, b: string): number =>
          a.localeCompare(b),
        ),
      );
      errors.push(...fail(
        bones.includes(exclusion.a) &&
          bones.includes(exclusion.b) &&
          exclusion.a !== exclusion.b &&
          exclusion.reason.trim().length > 0 &&
          !exclusions.includes(key),
        `collisionExclusions[${index}]`,
      ));
      exclusions.push(key);
    }
    if (mass > 0)
      errors.push(...fail(
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.scale(moment, 1 / mass),
            profile.centerOfMass,
          ),
        ) <= 1e-8,
        "centerOfMass: segment sum",
      ));
    for (const [i, joint] of profile.joints.entries()) {
      const path: string = `joints[${i}]`;
      const earlier: readonly IAutoMoviePhysicalJoint[] = profile.joints.slice(
        0,
        i,
      );
      errors.push(...fail(
        joint.id.trim().length > 0 &&
          !earlier.some((other): boolean => other.id === joint.id),
         `${path}.id`));
      errors.push(...fail(bones.includes(joint.parent), `${path}.parent`));
      errors.push(...fail(
        bones.includes(joint.child) &&
          joint.child !== joint.parent &&
          !earlier.some((other): boolean => other.child === joint.child),
        `${path}.child`,
      ));
      errors.push(...transform(joint.parentFrame, `${path}.parentFrame`));
      errors.push(...transform(joint.childFrame, `${path}.childFrame`));
      const parent: IAutoMoviePhysicalSegment | undefined = profile.segments.find(
        (segment: IAutoMoviePhysicalSegment): boolean =>
          segment.bone === joint.parent,
      );
      const child: IAutoMoviePhysicalSegment | undefined = profile.segments.find(
        (segment: IAutoMoviePhysicalSegment): boolean =>
          segment.bone === joint.child,
      );
      if (parent && child) {
        const first: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          parent.neutral.position,
          AutoMovieEngineQuaternion.rotateVector(
            parent.neutral.rotation,
            joint.parentFrame.position,
          ),
        );
        const second: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          child.neutral.position,
          AutoMovieEngineQuaternion.rotateVector(
            child.neutral.rotation,
            joint.childFrame.position,
          ),
        );
        errors.push(...fail(
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(first, second),
          ) <= 1e-8,
          `${path}.neutralAnchors`,
        ));
      }
      // A sequential chart names each joint-frame axis once.
      if (joint.order !== undefined)
        errors.push(...fail(
          joint.order.length === 3 &&
            joint.order.every(
              (axis, at, order): boolean => order.indexOf(axis) === at,
            ),
          `${path}.order`,
        ));
      for (const [j, axis] of joint.axes.entries()) {
        const location: string = `${path}.axes[${j}]`;
        errors.push(...fail(
          !joint.axes
            .slice(0, j)
            .some((other): boolean => other.axis === axis.axis),
           `${location}.axis`));
        errors.push(...fail(
          axis.minimum >= -Math.PI &&
            axis.maximum <= Math.PI &&
            axis.minimum <= axis.maximum,
          `${location}.limits`,
        ));
        errors.push(...fail(axis.stiffness >= 0, `${location}.stiffness`));
        errors.push(...fail(axis.damping >= 0, `${location}.damping`));
        errors.push(...fail(
          axis.passiveDamping === undefined || axis.passiveDamping >= 0,
          `${location}.passiveDamping`,
        ));
        errors.push(
          ...fail(axis.maximumTorque > 0, `${location}.maximumTorque`),
        );
        errors.push(...fail(
          axis.reverseTorque === undefined || axis.reverseTorque > 0,
          `${location}.reverseTorque`,
        ));
        errors.push(
          ...fail(axis.channel.trim().length > 0, `${location}.channel`),
        );
        if (axis.sourceDomain !== undefined) {
          const sign: number = axis.coordinateSign ?? 1;
          const low: number = sign === 1 ? axis.minimum : -axis.maximum;
          const high: number = sign === 1 ? axis.maximum : -axis.minimum;
          errors.push(...fail(
            axis.sourceDomain.minimum <= low && high <= axis.sourceDomain.maximum,
            `${location}.sourceDomain`,
          ));
        }
      }
    }
    function parentOf(bone: string): string | undefined {
      return profile.joints
        .filter(
          (joint: IAutoMoviePhysicalJoint): boolean => joint.child === bone,
        )
        .at(-1)?.parent;
    }
    const roots: string[] = bones.filter(
      (bone: string): boolean => parentOf(bone) === undefined,
    );
    errors.push(...fail(roots.length === 1, "joints: exactly one root"));
    for (const bone of bones) {
      const visited: string[] = [];
      let current: string | undefined = bone;
      while (current !== undefined && !visited.includes(current)) {
        visited.push(current);
        current = parentOf(current);
      }
      errors.push(...fail(current === undefined, `joints: cycle at ${bone}`));
    }
    return errors;
  }

  /**
   * Project both bodies' world inverse inertia tensors onto each joint axis,
   * giving relative-rotation inertia.
   */
  export function preparePhysicalJointInertia(
    child: AutoMovieEngineXpbdBody,
    parent?: AutoMovieEngineXpbdBody,
  ): (frame: IAutoMovieQuaternion) => IAutoMovieVector3 {
    /*
     * Project both bodies' world inverse inertia tensors onto each joint axis,
     * giving relative-rotation inertia.
     */
    const bodies: readonly AutoMovieEngineXpbdBody[] = parent
      ? [child, parent]
      : [child];
    return (frame: IAutoMovieQuaternion): IAutoMovieVector3 => {
      function inertia(axis: IAutoMovieVector3): number {
        const v: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          frame,
          axis,
        );
        const inverse: number = bodies.reduce(
          (sum: number, body: AutoMovieEngineXpbdBody): number =>
            sum + AutoMovieEngineVector3.dot(v, body.inverseInertia(v)),
          0,
        );
        if (inverse <= 0)
          throw new Error("Angular tracking needs a positive dynamic inertia");
        return 1 / inverse;
      }
      return {
        x: inertia(AXES[0]!),
        y: inertia(AXES[2]!),
        z: inertia(AXES[4]!),
      };
    };
  }

  /**
   * The principal moments and axes of a symmetric 3x3 inertia tensor, by a
   * Jacobi diagonalization of the tensor divided by its largest entry, so the
   * stopping criterion compares dimensionless numbers at any SI scale.
   *
   * The moments come back in ascending order with their axes as a right-handed
   * rotation from the principal frame to the tensor's frame. The input rows are
   * modified in place.
   *
   * @param tensor Three rows of three finite numbers, symmetric, kg m² or any
   *   one unit; modified in place.
   * @returns The ascending principal moments in the tensor's unit and the
   *   rotation whose columns are their axes.
   * @throws {Error} When every entry is zero.
   */
  export function physicalPrincipalAxes(
    source: readonly (readonly number[])[],
  ): IAutoMoviePrincipalTensorFrame {
    /*
     * The principal moments and axes of a symmetric 3x3 inertia tensor, by a Jacobi
     * diagonalization of the tensor divided by its largest entry, so the stopping
     * criterion compares dimensionless numbers at any SI scale.
     *
     * The moments come back in ascending order with their axes as a right-handed
     * rotation from the principal frame to the tensor's frame. The input rows are
     * modified in place.
     * Parameter tensor: Three rows of three finite numbers, symmetric, kg m² or any one
     * unit; modified in place.
     * Returns: The ascending principal moments in the tensor's unit and the
     * rotation whose columns are their axes.
     * When every entry is zero.
     */
    // Jacobi's stopping criterion must compare dimensionless entries rather
    // than mixing a fixed unit-one floor with moments measured in kg m².
    let scale: number = Number.NEGATIVE_INFINITY;
    for (const row of source)
      for (const value of row) scale = Math.max(scale, Math.abs(value));
    if (scale <= 0) throw new Error("Invalid aggregate inertia tensor");
    const tensor: number[][] = source.map((row): number[] =>
      row.map((value): number => value / scale),
    );
    const vectors: number[][] = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];

    // Symmetric Jacobi diagonalization, fixed pair order and bounded work.
    for (let sweep: number = 0; sweep < 32; sweep++) {
      let changed: boolean = false;
      for (const [p, q] of PAIRS) {
        const off: number = tensor[p]![q]!;
        if (
          Math.abs(off) <=
          Number.EPSILON *
            Math.max(Math.abs(tensor[p]![p]!), Math.abs(tensor[q]![q]!))
        )
          continue;
        changed = true;
        const angle: number =
          0.5 * Math.atan2(2 * off, tensor[q]![q]! - tensor[p]![p]!);
        const c: number = Math.cos(angle);
        const s: number = Math.sin(angle);
        const pp: number = tensor[p]![p]!;
        const qq: number = tensor[q]![q]!;
        const cc: number = c * c;
        const ss: number = s * s;
        const coupled: number = 2 * s * c * off;
        tensor[p]![p] = cc * pp - coupled + ss * qq;
        tensor[q]![q] = ss * pp + coupled + cc * qq;
        tensor[p]![q] = 0;
        tensor[q]![p] = 0;
        for (let k: number = 0; k < 3; k++) {
          if (k !== p && k !== q) {
            const kp: number = tensor[k]![p]!;
            const kq: number = tensor[k]![q]!;
            const rotatedP: number = c * kp - s * kq;
            const rotatedQ: number = s * kp + c * kq;
            tensor[k]![p] = rotatedP;
            tensor[p]![k] = rotatedP;
            tensor[k]![q] = rotatedQ;
            tensor[q]![k] = rotatedQ;
          }
          const vp: number = vectors[k]![p]!;
          const vq: number = vectors[k]![q]!;
          vectors[k]![p] = c * vp - s * vq;
          vectors[k]![q] = s * vp + c * vq;
        }
      }
      if (!changed) break;
    }
    // Adjacent strict swaps preserve the original order of equal moments.
    let firstIndex: number = 0;
    let secondIndex: number = 1;
    let thirdIndex: number = 2;
    if (tensor[firstIndex]![firstIndex]! > tensor[secondIndex]![secondIndex]!) {
      const previous: number = firstIndex;
      firstIndex = secondIndex;
      secondIndex = previous;
    }
    if (tensor[secondIndex]![secondIndex]! > tensor[thirdIndex]![thirdIndex]!) {
      const previous: number = secondIndex;
      secondIndex = thirdIndex;
      thirdIndex = previous;
    }
    if (tensor[firstIndex]![firstIndex]! > tensor[secondIndex]![secondIndex]!) {
      const previous: number = firstIndex;
      firstIndex = secondIndex;
      secondIndex = previous;
    }
    const first: IAutoMovieVector3 = {
      x: vectors[0]![firstIndex]!,
      y: vectors[1]![firstIndex]!,
      z: vectors[2]![firstIndex]!,
    };
    const second: IAutoMovieVector3 = {
      x: vectors[0]![secondIndex]!,
      y: vectors[1]![secondIndex]!,
      z: vectors[2]![secondIndex]!,
    };
    const third: IAutoMovieVector3 = {
      x: vectors[0]![thirdIndex]!,
      y: vectors[1]![thirdIndex]!,
      z: vectors[2]![thirdIndex]!,
    };
    const handedness: number =
      (first.y * second.z - first.z * second.y) * third.x +
      (first.z * second.x - first.x * second.z) * third.y +
      (first.x * second.y - first.y * second.x) * third.z;
    if (handedness < 0) {
      third.x *= -1;
      third.y *= -1;
      third.z *= -1;
    }
    return {
      moments: {
        x: tensor[firstIndex]![firstIndex]! * scale,
        y: tensor[secondIndex]![secondIndex]! * scale,
        z: tensor[thirdIndex]![thirdIndex]! * scale,
      },
      rotation: AutoMovieEngineMath.quaternionFromBasis(first, second, third),
    };
  }

  /**
   * Neutral bone transforms in the model frame, using the same unscaled rest FK
   * as pose resolution.
   */
  export function physicalModelRestTransforms(
    model: IAutoMovieModel,
  ): IPhysicalRestBone[] {
    /*
     * Neutral bone transforms in the model frame, using the same unscaled rest FK
     * as pose resolution.
     */
    const rests: IPhysicalRestBone[] = [];
    if (!model.skeleton) return rests;
    const pending: typeof model.skeleton.bones = [...model.skeleton.bones];
    if (
      pending.some((bone: (typeof pending)[number], index: number): boolean =>
        pending
          .slice(0, index)
          .some((earlier): boolean => earlier.bone === bone.bone),
      ) ||
      pending.filter(
        (bone: (typeof pending)[number]): boolean => bone.parent === null,
      ).length !== 1
    )
      throw new Error("Physical model requires unique bones and one root");
    while (pending.length) {
      const index: number = pending.findIndex(
        (bone: IAutoMovieBone): boolean =>
          bone.parent === null ||
          rests.some((rest): boolean => rest.bone === bone.parent),
      );
      if (index < 0)
        throw new Error("Physical model skeleton is disconnected or cyclic");
      const bone: (typeof pending)[number] = pending.splice(index, 1)[0]!;
      const parent: IAutoMovieRigidTransform =
        bone.parent === null
          ? {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            }
          : rests.find((rest): boolean => rest.bone === bone.parent)!.neutral;
      rests.push({
        bone: bone.bone,
        parent: bone.parent,
        neutral: {
          position: AutoMovieEngineVector3.add(
            parent.position,
            AutoMovieEngineQuaternion.rotateVector(
              parent.rotation,
              bone.rest.translation,
            ),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            parent.rotation,
            bone.rest.rotation,
          ),
        },
      });
    }
    return rests;
  }

  /**
   * Locate the actual joint anchor even when a primitive's bone origin is its
   * solid centre.
   */
  export function preparePhysicalJointPoint(
    profile: IAutoMoviePhysicalProfile,
    bone: string,
  ): (
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ) => IAutoMovieVector3 {
    /*
     * Locate the actual joint anchor even when a primitive's bone origin is its
     * solid centre.
     */
    const joint: IAutoMoviePhysicalJoint | undefined = profile.joints.find(
      (candidate: (typeof profile.joints)[number]): boolean =>
        candidate.child === bone,
    );
    const point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3 =
      preparePhysicalSupportPoint(joint?.childFrame.position);
    return (
      targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
    ): IAutoMovieVector3 => {
      const pose: IAutoMovieRigidTransform | undefined = targets[bone];
      if (!pose)
        throw new Error(`Physical joint point missing segment ${bone}`);
      return point(pose);
    };
  }

  /**
   * Parent-frame to child-frame rotation of one joint in a pose record, as the
   * native motor owner reads it.
   */
  export function preparePhysicalJointRelativeRotation(
    joint: IAutoMoviePhysicalJoint,
  ): (
    poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ) => IAutoMovieRigidTransform["rotation"] {
    /*
     * Parent-frame to child-frame rotation of one joint in a pose record, as the
     * native motor owner reads it.
     */
    const { parent, child, parentFrame, childFrame }: IAutoMoviePhysicalJoint =
      joint;
    return (
      poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
    ): IAutoMovieRigidTransform["rotation"] =>
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            poses[parent]!.rotation,
            parentFrame.rotation,
          ),
        ),
        AutoMovieEngineQuaternion.multiply(
          poses[child]!.rotation,
          childFrame.rotation,
        ),
      );
  }

  /**
   * Own sample/pose containers before replacing their fields. Metric vector
   * values remain borrowed immutable inputs until replaced.
   */
  export function copyPhysicalTarget(
    source: IAutoMovieSamplePhysicalTarget.IResult,
  ): IAutoMovieSamplePhysicalTarget.IResult {
    /*
     * Own sample/pose containers before replacing their fields. Metric vector
     * values remain borrowed immutable inputs until replaced.
     */
    return { ...source, pose: { ...source.pose } };
  }

  /**
   * Admit a relative joint rotation to the joint's one admitted set. A ball
   * joint gated by swing and twist (`range`) is admitted on that gate, the set
   * the range-of-motion gate and the take's range verdict read: the bone's
   * rest-relative rotation in its own frame (`basis q basis^-1`) brought into
   * the range (`swingTwistRange.project`: its direction back along its great
   * circle from rest to the region's radius there, its twist clamped to its
   * interval), closed form. In the range's own chart the set is convex, the
   * unit disc of directions times the twist interval (`swingTwistRange.chart`),
   * and the projection clamps each factor; no box applies, the clinical angles
   * being readings of such a joint, not limits. A joint declaring a sequential
   * chart (`order`) is admitted in it (`AutoMovieEnginePhysicalJointChart`):
   * each Tait-Bryan angle clamped into its free axis's range, a locked one held
   * at zero. Otherwise the solver's independent twist coordinates, 2
   * atan(q.axis / w) per free axis: with positive quaternion w, each free
   * coordinate is 2 atan(q.axis / w); locked coordinates require a zero
   * numerator. This projects that coordinate box, rather than claiming a
   * nearest rotation in geodesic distance. At a half turn the finite Rodrigues
   * representation stops within 1e-12 radians.
   */
  export function prepareProjectPhysicalJointRotation(
    joint: IAutoMoviePhysicalJoint,
  ): (
    rotation: IAutoMovieRigidTransform["rotation"],
  ) => IAutoMovieRigidTransform["rotation"] {
    /*
     * Admit a relative joint rotation to the joint's one admitted set. A ball joint
     * gated by swing and twist (`range`) is admitted on that gate, the set the
     * range-of-motion gate and the take's range verdict read: the bone's
     * rest-relative rotation in its own frame (`basis q basis^-1`) brought into the
     * range (`AutoMovieEngineSwingTwistRange.project`: its direction back along its great circle
     * from rest to the region's radius there, its twist clamped to its interval),
     * closed form. In the range's own chart the set is convex, the unit disc of
     * directions times the twist interval (`AutoMovieEngineSwingTwistRange.chart`), and the
     * projection clamps each factor; no box applies, the clinical angles being
     * readings of such a joint, not limits. A joint declaring a sequential chart
     * (`order`) is admitted in it (`AutoMovieEnginePhysicalJointChart`): each Tait-Bryan
     * angle clamped into its free axis's range, a locked one held at zero.
     * Otherwise the solver's independent twist coordinates, 2 atan(q.axis / w) per
     * free axis: with positive quaternion w, each free coordinate is 2 atan(q.axis
     * / w); locked coordinates require a zero numerator. This projects that
     * coordinate box, rather than claiming a nearest rotation in geodesic distance.
     * At a half turn the finite Rodrigues representation stops within 1e-12
     * radians.
     */
    function size(rotation: IAutoMovieRigidTransform["rotation"]): number {
      const norm: number = Math.hypot(
        rotation.x,
        rotation.y,
        rotation.z,
        rotation.w,
      );
      if (norm === 0) throw new Error("Invalid physical joint rotation");
      return norm;
    }
    if (joint.range !== undefined) {
      const gate: NonNullable<IAutoMoviePhysicalJoint["range"]> = joint.range;
      const inverse: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.inverse(gate.basis);
      const project: ReturnType<
        typeof AutoMovieEngineSwingTwistRange.prepareProject
      > = AutoMovieEngineSwingTwistRange.prepareProject(
        gate.constraint,
        gate.frame,
      );
      return (
        rotation: IAutoMovieRigidTransform["rotation"],
      ): IAutoMovieRigidTransform["rotation"] => {
        const norm: number = size(rotation);
        const unit: IAutoMovieRigidTransform["rotation"] = {
          x: rotation.x / norm,
          y: rotation.y / norm,
          z: rotation.z / norm,
          w: rotation.w / norm,
        };
        const own: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.multiply(gate.basis, unit),
            inverse,
          );
        const admitted: IAutoMovieRigidTransform["rotation"] =
          project(own);
        return admitted === own
          ? unit
          : AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.multiply(inverse, admitted),
                gate.basis,
              ),
            );
      };
    }
    // A joint with a sequential chart is admitted in it: each angle of the
    // rotation's decomposition clamped into its free axis's range, a locked
    // axis's held at zero, and the angles composed back.
    if (joint.order !== undefined) {
      const order: IAutoMoviePhysicalJointAxis["axis"][] = joint.order;
      const nearest: (rotation: IAutoMovieQuaternion) => number[] =
        AutoMovieEnginePhysicalJointChart.prepareNearest(joint);
      const compose: (values: readonly number[]) => IAutoMovieQuaternion =
        AutoMovieEnginePhysicalJointChart.prepareCompose(order);
      const ranges: readonly (IAutoMoviePhysicalJointAxis | undefined)[] =
        order.map(ranged);
      return (
        rotation: IAutoMovieRigidTransform["rotation"],
      ): IAutoMovieRigidTransform["rotation"] => {
        const norm: number = size(rotation);
        return compose(
          nearest({
            x: rotation.x / norm,
            y: rotation.y / norm,
            z: rotation.z / norm,
            w: rotation.w / norm,
          }).map((angle: number, at: number): number => {
            const range: IAutoMoviePhysicalJointAxis | undefined = ranges[at];
            return range === undefined
              ? 0
              : Math.max(range.minimum, Math.min(range.maximum, angle));
          }),
        );
      };
    }
    function ranged(
      axis: IAutoMoviePhysicalJointAxis["axis"],
    ): IAutoMoviePhysicalJointAxis | undefined {
      return joint.axes.find(
        (candidate: IAutoMoviePhysicalJointAxis): boolean =>
          candidate.axis === axis,
      );
    }
    const rangeX: IAutoMoviePhysicalJointAxis | undefined = ranged("x");
    const rangeY: IAutoMoviePhysicalJointAxis | undefined = ranged("y");
    const rangeZ: IAutoMoviePhysicalJointAxis | undefined = ranged("z");
    return (
      rotation: IAutoMovieRigidTransform["rotation"],
    ): IAutoMovieRigidTransform["rotation"] => {
      const norm: number = size(rotation);
      const sign: number = rotation.w < 0 ? -1 : 1;
      const denominator: number = Math.max(Math.abs(rotation.w) / norm, 1e-12);
      function coordinate(
        range: IAutoMoviePhysicalJointAxis | undefined,
        value: number,
      ): number {
        if (!range) return 0;
        const angle: number =
          2 * Math.atan2((value * sign) / norm, denominator);
        const admitted: number = Math.max(
          -Math.PI + 1e-12,
          Math.min(
            Math.PI - 1e-12,
            Math.max(range.minimum, Math.min(range.maximum, angle)),
          ),
        );
        return Math.tan(admitted / 2);
      }
      const x: number = coordinate(rangeX, rotation.x);
      const y: number = coordinate(rangeY, rotation.y);
      const z: number = coordinate(rangeZ, rotation.z);
      const length: number = Math.hypot(x, y, z, 1);
      return {
        x: x / length,
        y: y / length,
        z: z / length,
        w: 1 / length,
      };
    };
  }

  /**
   * Apply one admitted parent-joint-relative rotation to its declared
   * descendant tree, preserving every rigid anchor. Motor targets are mutable
   * working copies, never solved bodies.
   */
  export function prepareSetPhysicalTargetJointRotation(
    joint: IAutoMoviePhysicalJoint,
    descendants: readonly string[],
  ): (
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
    relative: IAutoMovieRigidTransform["rotation"],
  ) => Record<string, IAutoMovieRigidTransform> {
    return (
      targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
      relative: IAutoMovieRigidTransform["rotation"],
    ): Record<string, IAutoMovieRigidTransform> => {
    /*
     * Apply one admitted parent-joint-relative rotation to its declared descendant
     * tree, preserving every rigid anchor. Motor targets are mutable working
     * copies, never solved bodies.
     */
      const parent: IAutoMovieRigidTransform = targets[joint.parent]!;
      const child: IAutoMovieRigidTransform = targets[joint.child]!;
      const frame: IAutoMovieRigidTransform["rotation"] = AutoMovieEngineQuaternion.multiply(
        parent.rotation,
        joint.parentFrame.rotation,
      );
      const inverse = AutoMovieEngineQuaternion.inverse(frame);
      const current: IAutoMovieRigidTransform["rotation"] = AutoMovieEngineQuaternion.multiply(
        inverse,
        AutoMovieEngineQuaternion.multiply(
          child.rotation,
          joint.childFrame.rotation,
        ),
      );
      const rotation: IAutoMovieRigidTransform["rotation"] = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(frame, relative),
          AutoMovieEngineQuaternion.inverse(current),
        ),
        inverse,
      );
      const pivot: IAutoMovieRigidTransform["position"] = AutoMovieEngineVector3.add(
        parent.position,
        AutoMovieEngineQuaternion.rotateVector(
          parent.rotation,
          joint.parentFrame.position,
        ),
      );
      const turned: Record<string, IAutoMovieRigidTransform> = { ...targets };
      for (const bone of descendants) {
        const pose: IAutoMovieRigidTransform = targets[bone]!;
        turned[bone] = {
        ...pose,
        position: AutoMovieEngineVector3.add(
          pivot,
          AutoMovieEngineQuaternion.rotateVector(rotation, AutoMovieEngineVector3.subtract(pose.position, pivot)),
        ),
        // Incremental fits compose onto accepted poses instead of rebuilding
        // from one seed, so renormalize to keep roundoff from accumulating.
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(rotation, pose.rotation),
        ),
      };
      }
      return turned;
    };
  }

  /**
   * Rigidly carry a copied articulation from its reference root into a declared
   * root frame, preserving every relative joint transform and fixed anchor.
   */
  export function prepareRebasePhysicalTargets(
    root: string,
  ): (
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
    pose: IAutoMovieRigidTransform,
  ) => Record<string, IAutoMovieRigidTransform> {
    return (
      targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
      pose: IAutoMovieRigidTransform,
    ): Record<string, IAutoMovieRigidTransform> => {
    /*
     * Rigidly carry a copied articulation from its reference root into a declared
     * root frame, preserving every relative joint transform and fixed anchor.
     */
      const original: IAutoMovieRigidTransform = targets[root]!;
      const delta: IAutoMovieRigidTransform["rotation"] = AutoMovieEngineQuaternion.multiply(
        pose.rotation,
        AutoMovieEngineQuaternion.inverse(original.rotation),
      );
      return Object.fromEntries(
      Object.entries(targets).map(
        ([bone, target]: [string, IAutoMovieRigidTransform]): [
          string,
          IAutoMovieRigidTransform,
        ] => [
          bone,
          {
            position: AutoMovieEngineVector3.add(
              pose.position,
              AutoMovieEngineQuaternion.rotateVector(
                delta,
                AutoMovieEngineVector3.subtract(target.position, original.position),
              ),
            ),
            rotation: AutoMovieEngineQuaternion.multiply(delta, target.rotation),
          },
        ],
      ),
    );
    };
  }

  /**
   * The same articulated tree held from another segment: every joint on the
   * path from the old root to the new one is inverted, so the new root is the
   * fixed base of a fixed-pivot solve and the old root moves through the
   * inverted joints.
   *
   * Inverting a joint swaps its parent and child with their frames and mirrors
   * each axis range to `[-maximum, -minimum]`. This is exact for the solvers'
   * coordinates: a relative rotation is `normalize(tan(a_x / 2), tan(a_y / 2),
   * tan(a_z / 2), 1)` and its inverse negates the three vector parts, so the
   * inverted joint's coordinates are the negated originals and every ROM limit
   * is kept.
   *
   * @param profile An admitted fixed-pivot tree.
   * @param root The segment to hold.
   * @returns The rerooted profile, sharing every unchanged joint and segment.
   */
  export function rerootPhysicalProfile(
    profile: IAutoMoviePhysicalProfile,
    root: string,
  ): IAutoMoviePhysicalProfile {
    /*
     * The same articulated tree held from another segment: every joint on the path
     * from the old root to the new one is inverted, so the new root is the fixed
     * base of a fixed-pivot solve and the old root moves through the inverted
     * joints.
     *
     * Inverting a joint swaps its parent and child with their frames and mirrors
     * each axis range to `[-maximum, -minimum]`. This is exact for the solvers'
     * coordinates: a relative rotation is `normalize(tan(a_x / 2), tan(a_y / 2),
     * tan(a_z / 2), 1)` and its inverse negates the three vector parts, so the
     * inverted joint's coordinates are the negated originals and every ROM limit is
     * kept.
     * Parameter profile: An admitted fixed-pivot tree.
     * Parameter root: The segment to hold.
     * Returns: The rerooted profile, sharing every unchanged joint and segment.
     */
    function carrier(bone: string): IAutoMoviePhysicalJoint | undefined {
      return profile.joints.find(
        (joint: IAutoMoviePhysicalJoint): boolean => joint.child === bone,
      );
    }
    if (
      !profile.segments.some(
        (s: IAutoMoviePhysicalSegment): boolean => s.bone === root,
      )
    )
      throw new Error(`Unknown physical reroot segment ${root}`);
    const inverted: IAutoMoviePhysicalJoint[] = [];
    for (let joint = carrier(root); joint; joint = carrier(joint.parent))
      inverted.push(joint);
    const joints: IAutoMoviePhysicalJoint[] = profile.joints.map(
      (joint: IAutoMoviePhysicalJoint): IAutoMoviePhysicalJoint =>
        inverted.includes(joint)
          ? {
              ...joint,
              parent: joint.child,
              child: joint.parent,
              parentFrame: joint.childFrame,
              childFrame: joint.parentFrame,
              axes: joint.axes.map(
                (
                  axis: IAutoMoviePhysicalJointAxis,
                ): IAutoMoviePhysicalJointAxis => ({
                  ...axis,
                  minimum: -axis.maximum,
                  maximum: -axis.minimum,
                }),
              ),
            }
          : joint,
    );
    return { ...profile, joints };
  }

  /**
   * The vertices of a convex hull of a point set shrunk inward by a depth,
   * searching its hull afresh (see `physicalHullFacesErode`).
   *
   * @param points The hull's shape-local points, metres, spanning a volume.
   * @param depth The inward offset, metres; below the hull's `depth` about its
   *   centre, so the eroded solid keeps a volume.
   * @returns The eroded solid's vertices in the points' frame.
   * @throws {Error} When the depth leaves no volume.
   */
  export function preparePhysicalHullErode(
    points: readonly IAutoMovieVector3[],
  ): (depth: number) => IAutoMovieVector3[] {
    /*
     * The vertices of a convex hull of a point set shrunk inward by a depth,
     * searching its hull afresh (see `physicalHullFacesErode`).
     * Parameter points: The hull's shape-local points, metres, spanning a volume.
     * Parameter depth: The inward offset, metres; below the hull's `depth` about its
     * centre, so the eroded solid keeps a volume.
     * Returns: The eroded solid's vertices in the points' frame.
     * When the depth leaves no volume.
     */
    const hull: IAutoMoviePhysicalHullFaces.IHull =
      AutoMovieEnginePhysicalHullFaces.build(points);
    return (depth: number): IAutoMovieVector3[] =>
      AutoMovieEnginePhysics.physicalHullFacesErode(hull, depth);
  }

  /**
   * The vertices of a convex hull shrunk inward by a depth: every face plane
   * moves inward by `depth`, and the eroded solid is what remains behind all of
   * them.
   *
   * A vertex of the eroded solid is the meeting point of three moved planes
   * that lies behind every other moved plane, so each triple of faces is solved
   * by Cramer's rule and kept when it does.
   *
   * @param hull The hull, built once with its shape, spanning a volume.
   * @param depth The inward offset, metres; below the hull's `depth` about its
   *   centre, so the eroded solid keeps a volume.
   * @returns The eroded solid's vertices in the points' frame.
   * @throws {Error} When the depth leaves no volume.
   */
  export function physicalHullFacesErode(
    hull: IAutoMoviePhysicalHullFaces.IHull,
    depth: number,
  ): IAutoMovieVector3[] {
    /*
     * The vertices of a convex hull shrunk inward by a depth: every face plane
     * moves inward by `depth`, and the eroded solid is what remains behind all of
     * them.
     *
     * A vertex of the eroded solid is the meeting point of three moved planes that
     * lies behind every other moved plane, so each triple of faces is solved by
     * Cramer's rule and kept when it does.
     * Parameter hull: The hull, built once with its shape, spanning a volume.
     * Parameter depth: The inward offset, metres; below the hull's `depth` about its
     * centre, so the eroded solid keeps a volume.
     * Returns: The eroded solid's vertices in the points' frame.
     * When the depth leaves no volume.
     */
    if (depth >= hull.depth)
      throw new Error("A hull's erosion must leave a volume");
    const faces: IAutoMoviePhysicalHullFaces.IFace[] = hull.faces;
    const out: IAutoMovieVector3[] = [];
    for (let i: number = 0; i < faces.length; i++)
      for (let j: number = i + 1; j < faces.length; j++)
        for (let k: number = j + 1; k < faces.length; k++) {
          const a: IAutoMovieVector3 = faces[i]!.normal;
          const b: IAutoMovieVector3 = faces[j]!.normal;
          const c: IAutoMovieVector3 = faces[k]!.normal;
          const bc: IAutoMovieVector3 = AutoMovieEngineVector3.cross(b, c);
          const determinant: number = AutoMovieEngineVector3.dot(a, bc);
          if (Math.abs(determinant) < 1e-12) continue;
          // Cramer's rule for the point on all three moved planes.
          const point: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.add(
                AutoMovieEngineVector3.scale(bc, faces[i]!.offset - depth),
                AutoMovieEngineVector3.scale(
                  AutoMovieEngineVector3.cross(c, a),
                  faces[j]!.offset - depth,
                ),
              ),
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.cross(a, b),
                faces[k]!.offset - depth,
              ),
            ),
            1 / determinant,
          );
          if (
            faces.every(
              (face: IAutoMoviePhysicalHullFaces.IFace): boolean =>
                AutoMovieEngineVector3.dot(face.normal, point) -
                  (face.offset - depth) <=
                hull.tolerance,
            ) &&
            !out.some(
              (seen: IAutoMovieVector3): boolean =>
                AutoMovieEngineVector3.length(
                  AutoMovieEngineVector3.subtract(seen, point),
                ) <= hull.tolerance,
            )
          )
            out.push(point);
        }
    return out;
  }

  /**
   * The unit parameter of the point of a segment nearest a convex hull, or
   * deepest inside it, in the hull's own frame.
   *
   * Apart, the nearest pair of a hull and a segment is the point of their
   * Minkowski difference nearest the origin, which the Gilbert-Johnson-Keerthi
   * iteration finds exactly for two polytopes: each step adds the difference's
   * support point against the current nearest point and keeps the face of the
   * simplex nearest the origin (Ericson's region tests), and the segment
   * parameter is the barycentric mix of the simplex's segment ends. Once the
   * difference reaches within the hull's tolerance of the origin, the segment
   * meets the hull, and its deepest point minimises the greatest face plane
   * distance along it: a convex piecewise linear function of the parameter,
   * whose least value the walk along its upper envelope reaches exactly. A
   * segment that only grazes the hull within the tolerance takes the
   * iteration's parameter: that of its nearest point, or of the origin's
   * barycentric mix when a tetrahedron of the difference holds the origin.
   *
   * @param hull The hull, built once with its shape, spanning a volume.
   * @param a The segment's start, at parameter 0, in the same frame.
   * @param b Its end, at parameter 1.
   * @returns The parameter in [0, 1].
   * @throws {Error} When the points span no volume.
   */
  export function preparePhysicalHullFacesSegment(
    hull: IAutoMoviePhysicalHullFaces.IHull,
  ): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number {
    return prepareSolveHullSegment(hull);
  }

  /**
   * The parameter of the deepest point of a segment inside a convex hull of a
   * point set, searching its hull afresh (see `physicalHullFacesSegment`).
   *
   * @param points The hull's shape-local points, metres, spanning a volume.
   * @param a The segment's start, at parameter 0, in the same frame.
   * @param b Its end, at parameter 1.
   * @returns The parameter in [0, 1].
   * @throws {Error} When the points span no volume.
   */
  export function preparePhysicalHullSegment(
    points: readonly IAutoMovieVector3[],
  ): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number {
    /*
     * The parameter of the deepest point of a segment inside a convex hull of a
     * point set, searching its hull afresh (see `physicalHullFacesSegment`).
     * Parameter points: The hull's shape-local points, metres, spanning a volume.
     * Parameter a: The segment's start, at parameter 0, in the same frame.
     * Parameter b: Its end, at parameter 1.
     * Returns: The parameter in [0, 1].
     * When the points span no volume.
     */
    return preparePhysicalHullFacesSegment(
      AutoMovieEnginePhysicalHullFaces.build(points),
    );
  }

  /**
   * Prepare a surface witness reader for world segments.
   *
   * The parent pose places the shape's local transform in the world frame.
   * Coincident segment ends query a point. Optional nonnegative radii in metres
   * interpolate from the first end to the second and reduce the point distance
   * before minimization. A bare segment on a sphere's centre or a capsule's
   * axis uses the shape's local X direction for the normal.
   */
  export function preparePhysicalShapeNearest(
    shape: IAutoMoviePhysicalShape,
    taper?: readonly [number, number],
  ): (
    pose: IAutoMovieRigidTransform,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ) => IAutoMoviePhysicalShapeNearest.IResult {
    const nearestAt: ReturnType<
      typeof preparePhysicalShapeNearestQuery
    > = preparePhysicalShapeNearestQuery(shape, taper);
    return (
      pose: IAutoMovieRigidTransform,
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ): IAutoMoviePhysicalShapeNearest.IResult => nearestAt(pose)(a, b);
  }

  /**
   * The interval an admitted shape covers along a world direction: the lowest
   * and highest projections of its points onto a unit axis, metres from the
   * world origin. The shape is placed by its parent pose composed with its own
   * transform.
   *
   * @param pose The shape's parent pose, world metres.
   * @param shape The shape.
   * @param axis A unit direction, world frame.
   * @returns The low and high projections, metres along the axis.
   */
  export function preparePhysicalShapeSpan(
    shape: IAutoMoviePhysicalShape,
  ): (
    pose: IAutoMovieRigidTransform,
    axis: IAutoMovieVector3,
  ) => readonly [number, number] {
    return (
      pose: IAutoMovieRigidTransform,
      axis: IAutoMovieVector3,
    ): readonly [number, number] => {
    /*
     * The interval an admitted shape covers along a world direction: the lowest and
     * highest projections of its points onto a unit axis, metres from the world
     * origin. The shape is placed by its parent pose composed with its own
     * transform.
     * Parameter pose: The shape's parent pose, world metres.
     * Parameter shape: The shape.
     * Parameter axis: A unit direction, world frame.
     * Returns: The low and high projections, metres along the axis.
     */
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        pose.rotation,
        shape.transform.rotation,
      );
      const centre: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.add(
          pose.position,
          AutoMovieEngineQuaternion.rotateVector(
            pose.rotation,
            shape.transform.position,
          ),
        ),
        axis,
      );
    // The axis in the shape's own frame, so local points project directly.
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(rotation),
        axis,
      );
      if (shape.kind === "sphere")
      return [centre - shape.radius, centre + shape.radius];
      if (shape.kind === "capsule") {
        const half: number = shape.radius + shape.halfLength * Math.abs(local.y);
        return [centre - half, centre + half];
      }
      if (shape.kind === "box") {
        const half: number =
        shape.halfExtents.x * Math.abs(local.x) +
        shape.halfExtents.y * Math.abs(local.y) +
        shape.halfExtents.z * Math.abs(local.z);
        return [centre - half, centre + half];
      }
      if (shape.kind === "hull") {
        let lo: number = Infinity;
        let hi: number = -Infinity;
        for (const point of shape.points) {
          const along: number = AutoMovieEngineVector3.dot(point, local);
          lo = Math.min(lo, along);
          hi = Math.max(hi, along);
        }
        return [centre + lo, centre + hi];
      }
      shape satisfies never;
      throw new Error("Unknown physical shape kind");
    };
  }

  /**
   * A collider's core points, in its own frame: the points whose convex hull,
   * grown by the shape's rounding, is the shape. A hull's vertices and a box's
   * corners exactly, with no rounding; a sphere's centre and a capsule's axis
   * ends, grown by their radius.
   *
   * @param shape The collider.
   * @returns The core points, in the shape's own frame.
   */
  export function physicalShapeCore(
    shape: IAutoMoviePhysicalShape,
  ): IAutoMovieVector3[] {
    /*
     * A collider's core points, in its own frame: the points whose convex hull,
     * grown by the shape's rounding, is the shape. A hull's vertices and a box's
     * corners exactly, with no rounding; a sphere's centre and a capsule's axis
     * ends, grown by their radius. A projection or a hull of these bounds the
     * shape's flat-sided part, and the radius the rest.
     * Parameter shape: The collider.
     * Returns: The core points, in the shape's own frame.
     */
    if (shape.kind === "hull") return shape.points;
    if (shape.kind === "sphere") return [{ x: 0, y: 0, z: 0 }];
    if (shape.kind === "capsule")
      return [
        { x: 0, y: -shape.halfLength, z: 0 },
        { x: 0, y: shape.halfLength, z: 0 },
      ];
    const { x, y, z }: IAutoMovieVector3 = shape.halfExtents;
    return [-1, 1].flatMap((i: number): IAutoMovieVector3[] =>
      [-1, 1].flatMap((j: number): IAutoMovieVector3[] =>
        [-1, 1].map(
          (k: number): IAutoMovieVector3 => ({ x: i * x, y: j * y, z: k * z }),
        ),
      ),
    );
  }

  /**
   * A convex collider's support point: its world point farthest along a
   * direction, `s(d) = argmax_{p in S} p . d`, the mapping GJK and EPA query a
   * convex solid through (Gilbert, Johnson and Keerthi 1988; van den Bergen
   * 2003, "Collision Detection in Interactive 3D Environments", ch. 4).
   *
   * A sphere's is its centre plus its radius along the direction; a capsule's
   * the axis end farther along it plus the radius; a box's the corner whose
   * signs match the direction's in the box frame; a hull's the vertex of
   * greatest dot product. A zero direction returns the shape's centre.
   *
   * @param pose The shape's parent pose, world metres.
   * @param shape The shape.
   * @param direction A world direction; its length is not used.
   * @returns The support point, world metres.
   */
  export function preparePhysicalShapeSupport(
    shape: IAutoMoviePhysicalShape,
  ): (
    pose: IAutoMovieRigidTransform,
    direction: IAutoMovieVector3,
  ) => IAutoMovieVector3 {
    const placeAt: ReturnType<typeof preparePlaceShapeSupport> =
      preparePlaceShapeSupport(shape);
    const supportAt: ReturnType<typeof prepareReadShapeSupport> =
      prepareReadShapeSupport(shape);
    return (
      pose: IAutoMovieRigidTransform,
      direction: IAutoMovieVector3,
    ): IAutoMovieVector3 => supportAt(placeAt(pose))(direction);
  }

  /**
   * A collider's exact support surface in a specified bone-local outward
   * direction. Capsule ties select the segment midpoint rather than an
   * arbitrary cap; boxes select the face centre on tied coordinates; hulls
   * select the mean of the tied vertices.
   */
  export function preparePhysicalShapeSurfaceAnchor(
    shape: IAutoMoviePhysicalShape,
  ): (
    pose: IAutoMovieRigidTransform,
    normal: IAutoMovieVector3,
  ) => IAutoMoviePhysicalShapeSurfaceAnchor.IResult {
    const hull: IAutoMoviePhysicalHullFaces.IHull | undefined =
      shape.kind === "hull"
        ? AutoMovieEnginePhysics.physicalShapeHull(shape)
        : undefined;
    function sign(value: number): number {
      return Math.abs(value) < 1e-12 ? 0 : Math.sign(value);
    }
    return (
      pose: IAutoMovieRigidTransform,
      normal: IAutoMovieVector3,
    ): IAutoMoviePhysicalShapeSurfaceAnchor.IResult => {
    /*
     * A collider's exact support surface in a specified bone-local outward
     * direction. Capsule ties select the segment midpoint rather than an arbitrary
     * cap; boxes select the face centre on tied coordinates; hulls select the mean
     * of the tied vertices.
     */
      const world: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        pose.rotation,
        AutoMovieEngineVector3.normalize(normal),
      );
      const rotation: IAutoMovieRigidTransform["rotation"] =
      AutoMovieEngineQuaternion.multiply(
        pose.rotation,
        shape.transform.rotation,
      );
      const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(rotation),
        world,
      );
      let point: IAutoMovieVector3;
      if (shape.kind === "box")
      point = {
        x: sign(direction.x) * shape.halfExtents.x,
        y: sign(direction.y) * shape.halfExtents.y,
        z: sign(direction.z) * shape.halfExtents.z,
      };
      else if (shape.kind === "sphere" || shape.kind === "capsule")
      point = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(direction, shape.radius),
        {
          x: 0,
          y: shape.kind === "capsule" ? sign(direction.y) * shape.halfLength : 0,
          z: 0,
        },
      );
    else if (hull !== undefined) {
      // The support feature: the mean of the vertices farthest along the
      // direction, a vertex, an edge midpoint or a face's vertex mean.
        let reach: number = -Infinity;
        for (const vertex of hull.vertices)
        reach = Math.max(reach, AutoMovieEngineVector3.dot(vertex, direction));
        const support: IAutoMovieVector3[] = hull.vertices.filter(
        (vertex: IAutoMovieVector3): boolean =>
          AutoMovieEngineVector3.dot(vertex, direction) >= reach - hull.tolerance,
      );
        point = { x: 0, y: 0, z: 0 };
        for (const vertex of support)
        point = AutoMovieEngineVector3.add(
          point,
          AutoMovieEngineVector3.scale(vertex, 1 / support.length),
        );
      } else throw new Error("Unknown physical shape kind");
      return {
        point: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            pose.position,
            AutoMovieEngineQuaternion.rotateVector(
              pose.rotation,
              shape.transform.position,
            ),
          ),
          AutoMovieEngineQuaternion.rotateVector(rotation, point),
        ),
        normal: world,
      };
    };
  }

  /**
   * Resolve an authored support point from its owning bone, including rigs
   * without a separate foot bone.
   */
  export function preparePhysicalSupportPoint(
    localPoint?: IAutoMovieVector3,
  ): (pose: IAutoMovieRigidTransform) => IAutoMovieVector3 {
    /*
     * Resolve an authored support point from its owning bone, including rigs
     * without a separate foot bone.
     */
    return localPoint
      ? (pose: IAutoMovieRigidTransform): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            pose.position,
            AutoMovieEngineQuaternion.rotateVector(pose.rotation, localPoint),
          )
      : (pose: IAutoMovieRigidTransform): IAutoMovieVector3 => ({
          ...pose.position,
        });
  }

  /**
   * Evaluate one frame's coupled and ordinary relationships against the same
   * pre-binding snapshot. Geometric receipts retain null impulse.
   */
  export function prepareBindPhysicalKinematicFrame(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    geometry: IAutoMoviePreparePhysicalGeometry.IQueries,
    profiles: Record<string, IAutoMoviePhysicalProfile> = Object.fromEntries(
      input.bodies.map(
        (
          body: IAutoMoviePhysicalSimulationInput.IBody,
        ): [string, IAutoMoviePhysicalProfile] => [body.id, body.profile],
      ),
    ),
    coupling?: IAutoMovieEnginePhysicalBinding.ICoupledTargetRun,
  ): (
    step: number,
    frame: IAutoMoviePhysicalFrame,
    previous: IAutoMoviePhysicalFrame | undefined,
  ) => IBindPhysicalKinematicFrameResult {
    const floor: number = input.floor - input.contactTolerance!;
    const velocityBetween = preparePhysicalTargetSampler.preparePhysicalTargetVelocity(
      input.rate,
    );
    const prepared: readonly IBindPhysicalKinematicFrameBody[] =
      input.bodies.map((body): IBindPhysicalKinematicFrameBody => ({
        body,
        supports: AutoMovieEnginePhysics.preparePhysicalContactSupportGoals(
          body,
          input.floor,
          input.contactTolerance!,
          input.rate,
        ),
        plan: AutoMovieEnginePhysics.preparePlanPhysicalContactTargets({
          body: body.id,
          profiles,
          selfAvoidance: body.selfAvoidance,
          geometry,
          floor,
        }),
        // Each contact binding's two colliders, by the step that binds them.
        contacts: body.targets.map((target) =>
          (target.bindings ?? []).flatMap(
            (binding): IBindPhysicalKinematicFrameContact[] => {
              if (binding.kind !== "contact") return [];
              const source: IAutoMoviePhysicalShape = body.profile.segments
                .find(
                  (segment: IAutoMoviePhysicalSegment): boolean =>
                    segment.bone === binding.source.bone,
                )!
                .shapes.find(
                  (shape: IAutoMoviePhysicalShape): boolean =>
                    shape.id === binding.source.shape,
                )!;
              const other: IAutoMoviePhysicalShape = profiles[
                binding.target.body
              ]!.segments.find(
                (segment: IAutoMoviePhysicalSegment): boolean =>
                  segment.bone === binding.target.bone,
              )!.shapes.find(
                (shape: IAutoMoviePhysicalShape): boolean =>
                  shape.id === binding.target.shape,
              )!;
              const a = { body: body.id, bone: binding.source.bone, shape: source };
              const b = { body: binding.target.body, bone: binding.target.bone, shape: other };
              return [{
                source: a,
                target: b,
                contact: preparePhysicalGeometryContact(
                  geometry,
                  preparePhysicalGeometryShape(geometry, a),
                  preparePhysicalGeometryShape(geometry, b),
                ),
              }];
            },
          ),
        ),
      }));
    const prepareAdmission = coupling === undefined
      ? undefined
      : preparePhysicalContactBindingAdmission(input.bodies);
    const groups:
      | readonly (readonly IBindPhysicalKinematicFrameGroup[] | undefined)[]
      | undefined = coupling?.schedule.map((scheduled, step) =>
      scheduled?.map((group): IBindPhysicalKinematicFrameGroup => {
        const refused: boolean =
          group.step !== step ||
          group.bodies.some(
            (body: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
              !input.bodies.includes(body) ||
              body.targets[step]?.coupledGroup !== group.group,
          );
        return {
          group,
          refused,
          fit: refused
            ? undefined
            : prepareFitPhysicalCoupledTargetGroup(
                group,
                { scene: input, geometry, floor },
                prepareAdmission!,
              ),
          members: group.bodies.map(
            (body): IBindPhysicalKinematicFrameBody =>
              prepared[input.bodies.indexOf(body)]!,
          ),
        };
      }),
    );
    return (
      step: number,
      frame: IAutoMoviePhysicalFrame,
      previous: IAutoMoviePhysicalFrame | undefined,
    ): IBindPhysicalKinematicFrameResult => {
    /*
     * Evaluate one frame's coupled and ordinary relationships against the same
     * pre-binding snapshot. Geometric receipts retain null impulse.
     */
      const actual: IAutoMoviePhysicalFrame["bodies"] = frame.bodies;
      const t: number = step / input.rate;
      const fits: IBindPhysicalKinematicFrameFit[] | undefined =
      groups?.[step]?.map(
          ({
            group,
            refused,
            fit,
            members,
          }): IBindPhysicalKinematicFrameFit => {
            if (refused)
              throw new AutoMovieEnginePhysicalCoupledTargetError({
                step,
                group: group.group,
                members: group.members,
                kind: "refused",
                reason: "declaration",
                detail:
                  "The admitted group does not match this frame's authored targets.",
              });
            return fit!({
              actual,
              members: members.map(
                ({
                  body,
                  supports,
                }): Parameters<
                  ReturnType<typeof prepareFitPhysicalCoupledTargetGroup>
                >[0]["members"][number] => {
                  const target: IAutoMoviePhysicalSimulationInput.ITarget =
                    body.targets[step]!;
                  return {
                    body: body.id,
                    target,
                    supports: supports(target, t, step),
                  };
                },
              ),
            });
          },
        );

      const bodies: IAutoMoviePhysicalFrame["bodies"] = Object.assign(
        Object.create(null),
        actual,
      );
      for (const { body, supports, plan } of prepared) {
        const target: IAutoMoviePhysicalSimulationInput.ITarget =
        body.targets[step]!;
        const coupled: IAutoMoviePoses | undefined = fits
        ?.filter(
          (fit: IBindPhysicalKinematicFrameFit): boolean =>
            Object.hasOwn(fit.targets, body.id),
        )
        .at(-1)?.targets[body.id];
        if (target.coupledGroup !== undefined && coupled === undefined)
        throw new AutoMovieEnginePhysicalCoupledTargetError({
          step,
          group: target.coupledGroup ?? "",
          members: [body.id],
          kind: "refused",
          reason: "declaration",
          detail: "The frame requires an admitted coupled target group.",
        });
        if (
        coupled === undefined &&
        !target.bindings?.length &&
        !target.pointBounds?.length &&
        !body.selfAvoidance
      )
        continue;
        const planned: IAutoMoviePoses =
        coupled ??
        plan({
          targets: target.segments,
          actual,
          bindings: target.bindings ?? [],
          pointBounds: target.pointBounds,
          supports: supports(target, t, step),
        }).targets;
        bodies[body.id] = Object.fromEntries(
        Object.entries(planned).map(
          ([bone, pose]: [string, IAutoMovieRigidTransform]): [
            string,
            IAutoMoviePhysicalSegmentState,
          ] => {
            const sampled: ReturnType<typeof velocityBetween> =
              velocityBetween(previous?.bodies[body.id]?.[bone] ?? pose, pose);
            return [
              bone,
              {
                ...pose,
                velocity: sampled.velocity,
                angularVelocity: sampled.angularVelocity,
              },
            ];
          },
        ),
      );
      }
      const contacts: IAutoMovieContactReceipt[] = [];
      for (const body of prepared)
      for (const { source, target, contact } of body.contacts[step]!) {
        const receipt: IAutoMovieContactReceipt | null = contact(
          bodies[source.body]![source.bone]!,
          bodies[target.body]![target.bone]!,
          frame.time,
        );
        if (
          receipt &&
          !contacts.some((found): boolean => found.id === receipt.id)
        )
          contacts.push(receipt);
      }
      return {
      frame: { ...frame, bodies },
      contacts,
      ...(fits === undefined
        ? {}
        : {
            fits: fits.map(
              (fit: IBindPhysicalKinematicFrameFit) =>
                fit.report,
            ),
          }),
    };
    };
  }

  /** One frame bound to its targets, with what the binding found. */
  export interface IBindPhysicalKinematicFrameResult {
    /** The bound frame. */
    frame: IAutoMoviePhysicalFrame;

    /** The bound contacts' receipts, one per id, in the bindings' order. */
    contacts: IAutoMovieContactReceipt[];

    /** The coupled groups' reports, when this step has any. */
    fits?: IBindPhysicalKinematicFrameFit["report"][];
  }

  /**
   * Authored state remains first-class and uses finite differences only for
   * reported velocities.
   */
  export function prepareCreatePhysicalKinematicFrame(
    input: IAutoMoviePhysicalSimulationInput.IInput,
  ): (step: number) => IAutoMoviePhysicalFrame {
    const velocityBetween = preparePhysicalTargetSampler.preparePhysicalTargetVelocity(
      input.rate,
    );
    return (step: number): IAutoMoviePhysicalFrame => {
    /*
     * Authored state remains first-class and uses finite differences only for
     * reported velocities.
     */
      const bodies: IAutoMoviePhysicalFrame["bodies"] = Object.create(null);
      for (const body of input.bodies) {
        const segments: IAutoMoviePhysicalFrame["bodies"][string] =
        Object.create(null);
        bodies[body.id] = segments;
        const targets = body.targets[step]!.segments;
        const previous = body.targets[Math.max(0, step - 1)]!.segments;
        for (const segment of body.profile.segments) {
          const pose: IAutoMovieRigidTransform = targets[segment.bone]!;
          const before: IAutoMovieRigidTransform = previous[segment.bone]!;
          segments[segment.bone] = {
          ...structuredClone(pose),
          ...(step === 0
            ? {
                velocity: AutoMovieEngineVector3.scale(
                  AutoMovieEngineVector3.subtract(pose.position, before.position),
                  0,
                ),
                angularVelocity: { x: 0, y: 0, z: 0 },
              }
            : velocityBetween(before, pose)),
        };
        }
      }
      return { time: step / input.rate, bodies };
    };
  }

  /**
   * Size declared actuators from the entire neutral downstream load about each
   * joint. The parallel-axis term includes equipment and small coordinate
   * carriers without altering physical masses. These are control assumptions,
   * not muscle measurements. Active gains use an isotropic upper bound on the
   * neutral subtree tensor: bending a downstream limb can move its load off the
   * neutral twist axis. Passive damping uses directional inertia and has no
   * preferred rest angle.
   */
  export function derivePhysicalActuators(
    segments: readonly IAutoMoviePhysicalSegment[],
    joints: readonly IAutoMoviePhysicalJoint[],
    options: IAutoMovieDerivePhysicalActuators.IOptions,
  ): IAutoMoviePhysicalJoint[] {
    /*
     * Size declared actuators from the entire neutral downstream load about each
     * joint. The parallel-axis term includes equipment and small coordinate
     * carriers without altering physical masses. These are control assumptions, not
     * muscle measurements. Active gains use an isotropic upper bound on the neutral
     * subtree tensor: bending a downstream limb can move its load off the neutral
     * twist axis. Passive damping uses directional inertia and has no preferred
     * rest angle.
     */
    if (
      options.frequency <= 0 ||
      options.torquePerKg <= 0 ||
      options.dampingRatio < 0 ||
      (options.passiveRate ?? 0) < 0
    )
      throw new Error("Invalid physical actuator assumptions");
    return joints.map(
      (joint: (typeof joints)[number]): IAutoMoviePhysicalJoint => {
        const child: IAutoMoviePhysicalSegment = segments.find(
          (segment: (typeof segments)[number]): boolean =>
            segment.bone === joint.child,
        )!;
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          child.neutral.position,
          AutoMovieEngineQuaternion.rotateVector(
            child.neutral.rotation,
            joint.childFrame.position,
          ),
        );
        const rotation: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEngineQuaternion.multiply(child.neutral.rotation, joint.childFrame.rotation);
        const descendants: string[] = [joint.child];
        for (const bone of descendants)
          for (const link of joints)
            if (link.parent === bone && !descendants.includes(link.child))
              descendants.push(link.child);
        const load: IAutoMoviePhysicalSegment[] = segments.filter(
          (segment: (typeof segments)[number]): boolean =>
            descendants.includes(segment.bone),
        );
        const mass: number = load.reduce(
          (sum: number, segment: IAutoMoviePhysicalSegment): number =>
            sum + segment.mass,
          0,
        );
        const reference: number = load.reduce(
          (sum: number, segment: IAutoMoviePhysicalSegment): number => {
            const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.add(
                segment.neutral.position,
                AutoMovieEngineQuaternion.rotateVector(
                  segment.neutral.rotation,
                  segment.centerOfMass,
                ),
              ),
              point,
            );
            return (
              sum +
              Math.max(segment.inertia.x, segment.inertia.y, segment.inertia.z) +
              segment.mass * AutoMovieEngineVector3.dot(displacement, displacement)
            );
          },
          0,
        );
        return {
          ...joint,
          axes: joint.axes.map(
            (axis: (typeof joint.axes)[number]): IAutoMoviePhysicalJointAxis => {
              const unit: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
              unit[axis.axis] = 1;
              const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
                rotation,
                unit,
              );
              const inertia: number = load.reduce(
                (sum: number, segment: IAutoMoviePhysicalSegment): number => {
                  const principal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
                    AutoMovieEngineQuaternion.inverse(
                      AutoMovieEngineQuaternion.multiply(
                        segment.neutral.rotation,
                        segment.inertiaRotation,
                      ),
                    ),
                    direction,
                  );
                  const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
                    AutoMovieEngineVector3.add(
                      segment.neutral.position,
                      AutoMovieEngineQuaternion.rotateVector(
                        segment.neutral.rotation,
                        segment.centerOfMass,
                      ),
                    ),
                    point,
                  );
                  return (
                    sum +
                    segment.inertia.x * principal.x ** 2 +
                    segment.inertia.y * principal.y ** 2 +
                    segment.inertia.z * principal.z ** 2 +
                    segment.mass *
                      AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(displacement, direction)) ** 2
                  );
                },
                0,
              );
              return {
                ...axis,
                stiffness: reference * options.frequency ** 2,
                damping: 2 * options.dampingRatio * reference * options.frequency,
                maximumTorque: mass * options.torquePerKg,
                passiveDamping: inertia * (options.passiveRate ?? 0),
              };
            },
          ),
        };
      },
    );
  }

  /**
   * Map actual rig-local clinical axes and degree limits into physical joint
   * frames.
   */
  export function derivePhysicalModelJoints(
    model: IAutoMovieModel,
    segments: readonly IAutoMoviePhysicalSegment[],
    actuator: IAutoMovieDerivePhysicalActuators.IOptions,
  ): IAutoMoviePhysicalJoint[] {
    /*
     * Map actual rig-local clinical axes and degree limits into physical joint
     * frames.
     */
    if (
      actuator.frequency <= 0 ||
      actuator.torquePerKg <= 0 ||
      actuator.dampingRatio < 0
    )
      throw new Error("Invalid model actuator assumptions");
    const joints: IAutoMoviePhysicalJoint[] = (model.skeleton?.bones ?? [])
      .filter((bone: IAutoMovieBone): boolean => bone.parent !== null)
      .map((bone: IAutoMovieBone): IAutoMoviePhysicalJoint => {
        const parent: IAutoMoviePhysicalSegment = segments.find(
          (segment: (typeof segments)[number]): boolean =>
            segment.bone === bone.parent,
        )!;
        const child: IAutoMoviePhysicalSegment = segments.find(
          (segment: (typeof segments)[number]): boolean =>
            segment.bone === bone.bone,
        )!;
        const source: IAutoMovieJointAxes = AutoMovieEngineKinematics.normalizeJointAxes(
          bone.axes ??
            AutoMovieEngineHumanoidJointAxes[bone.bone] ??
            AutoMovieEngineDefaultJointAxes,
          `physical.${bone.bone}`,
        );
        const x: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          source.flexion,
        );
        const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          source.twist,
        );
        const z: IAutoMovieVector3 = AutoMovieEngineVector3.cross(x, y);
        const abduction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          source.abduction,
        );
        if (
          Math.abs(AutoMovieEngineVector3.dot(x, y)) > 1e-6 ||
          Math.abs(Math.abs(AutoMovieEngineVector3.dot(z, abduction)) - 1) >
            1e-6
        )
          throw new Error(
            `Physical model axes are not orthogonal: ${bone.bone}`,
          );
        const basis: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEngineMath.quaternionFromBasis(x, y, z);
        const constraint: IAutoMovieJointConstraint | null =
          AutoMovieEngineKinematics.getConstraint(bone.bone, bone.constraint);
        const inertia: number = Math.max(
          child.inertia.x,
          child.inertia.y,
          child.inertia.z,
        );
        const axes: IAutoMoviePhysicalJointAxis[] = (
          ["flexion", "twist", "abduction"] as const
        ).flatMap(
          (
            name: "flexion" | "twist" | "abduction",
            index: number,
          ): IAutoMoviePhysicalJointAxis[] => {
            const range: IAutoMovieJointConstraint["flexion"] | undefined =
              constraint?.[name];
            if (constraint && range === null) return [];
            const sign: 1 | -1 =
              name === "abduction" &&
              AutoMovieEngineVector3.dot(z, abduction) < 0
                ? -1
                : 1;
            const minimum: number = ((range?.min ?? -180) * Math.PI) / 180;
            const maximum: number = ((range?.max ?? 180) * Math.PI) / 180;
            return [
              {
                axis: index === 0 ? "x" : index === 1 ? "y" : "z",
                minimum: sign === 1 ? minimum : -maximum,
                maximum: sign === 1 ? maximum : -minimum,
                coordinateSign: sign,
                sourceDomain: { minimum, maximum },
                channel: `${bone.bone}.${name}`,
                stiffness: inertia * actuator.frequency ** 2,
                damping:
                  2 * actuator.dampingRatio * inertia * actuator.frequency,
                maximumTorque: child.mass * actuator.torquePerKg,
              },
            ];
          },
        );
        return {
          id: bone.bone,
          parent: parent.bone,
          child: child.bone,
          parentFrame: {
            position: AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.inverse(parent.neutral.rotation),
              AutoMovieEngineVector3.subtract(
                child.neutral.position,
                parent.neutral.position,
              ),
            ),
            rotation: AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.inverse(parent.neutral.rotation),
                child.neutral.rotation,
              ),
              basis,
            ),
          },
          childFrame: { position: { x: 0, y: 0, z: 0 }, rotation: basis },
          axes,
        };
      });
    return AutoMovieEnginePhysics.derivePhysicalActuators(
      segments,
      joints,
      actuator,
    );
  }

  /**
   * A joint rotation brought inside its clinical swing-twist limit (Baerlocher
   * and Boulic 2001, "Parametrization and range of motion of the
   * ball-and-socket joint", The Visual Computer 17(7)).
   *
   * The rotation splits as `q = swing * twist`: the twist is the rotation about
   * the twist axis `a` with the same projection, `twist = normalize(w, (v . a)
   * a)`, and the swing is `q * twist^-1`, a rotation about an axis
   * perpendicular to `a`. The twist angle is clamped into its range. The
   * swing's rotation vector has components `u` and `v` about the two swing
   * axes; outside the quadrant's ellipse `(u / U)^2 + (v / V)^2 <= 1`, with `U`
   * and `V` the range ends on the vector's side, it is scaled back onto the
   * ellipse along its own direction. The limited rotation is the limited swing
   * times the limited twist; a rotation inside the limit is returned as given.
   *
   * @param limit The joint's swing-twist limit.
   * @param rotation The joint frame's relative rotation.
   * @returns The limited rotation.
   */
  export function prepareLimitPhysicalSwingTwist(
    limit: IAutoMoviePhysicalJoint.ISwingTwist,
  ): (rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion {
    const a: IAutoMovieVector3 = limit.twistAxis;
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      a,
      limit.swingAxis,
    );
    return (rotation: IAutoMovieQuaternion): IAutoMovieQuaternion => {
    /*
     * A joint rotation brought inside its clinical swing-twist limit (Baerlocher
     * and Boulic 2001, "Parametrization and range of motion of the ball-and-socket
     * joint", The Visual Computer 17(7)).
     *
     * The rotation splits as `q = swing * twist`: the twist is the rotation about
     * the twist axis `a` with the same projection, `twist = normalize(w, (v . a)
     * a)`, and the swing is `q * twist^-1`, a rotation about an axis perpendicular
     * to `a`. The twist angle is clamped into its range. The swing's rotation
     * vector has components `u` and `v` about the two swing axes; outside the
     * quadrant's ellipse `(u / U)^2 + (v / V)^2 <= 1`, with `U` and `V` the range
     * ends on the vector's side, it is scaled back onto the ellipse along its own
     * direction. The limited rotation is the limited swing times the limited twist;
     * a rotation inside the limit is returned as given.
     * Parameter limit: The joint's swing-twist limit.
     * Parameter rotation: The joint frame's relative rotation.
     * Returns: The limited rotation.
     */
      const q: IAutoMovieQuaternion =
      rotation.w < 0
        ? { x: -rotation.x, y: -rotation.y, z: -rotation.z, w: -rotation.w }
        : rotation;
      const projection: number = q.x * a.x + q.y * a.y + q.z * a.z;
      const norm: number = Math.hypot(q.w, projection);
      const twist: IAutoMovieQuaternion =
      norm > 0
        ? {
            x: (a.x * projection) / norm,
            y: (a.y * projection) / norm,
            z: (a.z * projection) / norm,
            w: q.w / norm,
          }
        : { x: 0, y: 0, z: 0, w: 1 };
      const swing: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        q,
        AutoMovieEngineQuaternion.inverse(twist),
      );
      const angle: number = 2 * Math.atan2(projection, q.w);
      const limitedAngle: number = Math.max(
        limit.twist.minimum,
        Math.min(limit.twist.maximum, angle),
      );
      const vector: IAutoMovieVector3 = AutoMovieEnginePhysicalRotationVector.log(
        swing,
      );
      const su: number = AutoMovieEngineVector3.dot(vector, limit.swingAxis);
      const sv: number = AutoMovieEngineVector3.dot(vector, v);
      const bu: number = su >= 0 ? limit.swingU.maximum : -limit.swingU.minimum;
      const bv: number = sv >= 0 ? limit.swingV.maximum : -limit.swingV.minimum;
      const measure: number =
      (bu > 0 ? (su / bu) ** 2 : su === 0 ? 0 : Infinity) +
      (bv > 0 ? (sv / bv) ** 2 : sv === 0 ? 0 : Infinity);
      if (measure <= 1 && limitedAngle === angle) return rotation;
      const shrink: number = measure > 1 ? 1 / Math.sqrt(measure) : 1;
      const limitedSwing: IAutoMovieQuaternion = AutoMovieEnginePhysicalRotationVector.exp(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(limit.swingAxis, su * shrink),
          AutoMovieEngineVector3.scale(v, sv * shrink),
        ),
      );
      const limitedTwist: IAutoMovieQuaternion = AutoMovieEnginePhysicalRotationVector.exp(
        AutoMovieEngineVector3.scale(a, limitedAngle),
      );
      return AutoMovieEngineQuaternion.multiply(limitedSwing, limitedTwist);
    };
  }

  /**
   * Freeze only strictly violated inequality rows for finite-difference probes.
   * Exact one-sided boundaries remain free to depart into slack; equal finite
   * sides use one signed row selected to match the current nonlinear error.
   * Nonlinear merit remains clamped separately.
   */
  export function prepareLinearizePhysicalInterval(
    minimum?: number,
    maximum?: number,
  ): (value: number) => (probe: number) => number[] {
    /*
     * Freeze only strictly violated inequality rows for finite-difference probes.
     * Exact one-sided boundaries remain free to depart into slack; equal finite
     * sides use one signed row selected to match the current nonlinear error.
     * Nonlinear merit remains clamped separately.
     */
    const equality: boolean = minimum !== undefined && minimum === maximum;
    return (value: number): ((probe: number) => number[]) => {
      const below: boolean =
        minimum !== undefined &&
        ((equality && value <= minimum) || value < minimum);
      const above: boolean = maximum !== undefined && value > maximum;
      return (probe: number): number[] => [
        ...(minimum !== undefined ? [below ? probe - minimum : 0] : []),
        ...(maximum !== undefined ? [above ? probe - maximum : 0] : []),
      ];
    };
  }

  /**
   * Freeze local witnesses once and differentiate only rows affected by the
   * probed joint subtree. Every row remains present, including invariant self
   * distances.
   */
  export function prepareLinearizePhysicalTargetRows(
    rows: readonly IAutoMovieLinearizePhysicalTargetRows.IRows[],
  ): (
    accepted: IAutoMoviePoses,
  ) => (probe: IAutoMoviePoses, moved?: readonly string[]) => number[] {
    return (accepted: IAutoMoviePoses) => {
    /*
     * Freeze local witnesses once and differentiate only rows affected by the
     * probed joint subtree. Every row remains present, including invariant self
     * distances.
     */
      const models: ((probe: IAutoMoviePoses) => number[])[] = rows.map(
      (
        row: IAutoMovieLinearizePhysicalTargetRows.IRows,
      ): ((probe: IAutoMoviePoses) => number[]) => row.linearize(accepted),
    );
      const baseline: number[][] = models.map(
        (model: (probe: IAutoMoviePoses) => number[]): number[] =>
          model(accepted),
      );
      return (probe: IAutoMoviePoses, moved?: readonly string[]): number[] =>
      rows.flatMap(
        (
          row: IAutoMovieLinearizePhysicalTargetRows.IRows,
          index: number,
        ): number[] => {
          if (moved === undefined) return models[index]!(probe);
          const affected: string[] = row.bones.filter((bone: string): boolean =>
            moved.includes(bone),
          );
          return !affected.length ||
            (row.rigidInvariant && affected.length === row.bones.length)
            ? baseline[index]!
            : models[index]!(probe);
        },
      );
    };
  }

  /**
   * Measure every native angular constraint from displayed bone frames. A ball
   * joint gated by swing and twist (`range`) is measured on that gate, the set
   * its projection admits (`projectPhysicalJointRotation`): the swing (`x`)
   * past the region's radius on its great circle and the twist (`y`) past its
   * interval, radians, the third entry zero. A joint that declares a sequential
   * chart (`order`) is read in it, as the solver admits it
   * (`projectPhysicalJointRotation`): each Tait-Bryan angle of the chart's
   * reading (`AutoMovieEnginePhysicalJointChart.nearest`) against its free
   * axis's range, a locked axis's, with the turn that reading leaves about it,
   * against zero; a pose the solver admitted then reads within its limits.
   * Otherwise free-axis limits use the wrapped twist projection 2
   * atan2(q.axis,q.w). Locked coordinates use 2 asin(q.axis), avoiding a false
   * pi error when another free axis is at a half turn. Results are radians;
   * native numerical tolerance belongs to the caller, rather than being
   * subtracted from the measurement.
   */
  export function prepareMeasurePhysicalJointLimits(
    joint: IAutoMovieMotionGeometry["joints"][number] &
      Pick<AutoMovieEnginePhysicalJointChart.IJoint, "order"> &
      Pick<IAutoMoviePhysicalJoint, "range">,
  ): (
    parent: IAutoMovieRigidTransform,
    child: IAutoMovieRigidTransform,
  ) => IAutoMovieMeasurePhysicalJointLimits.IResult {
    /*
     * Measure every native angular constraint from displayed bone frames. A ball
     * joint gated by swing and twist (`range`) is measured on that gate, the set
     * its projection admits (`projectPhysicalJointRotation`): the swing (`x`) past
     * the region's radius on its great circle and the twist (`y`) past its
     * interval, radians, the third entry zero. A joint that declares a sequential
     * chart (`order`) is read in it, as the solver admits it
     * (`projectPhysicalJointRotation`): each Tait-Bryan angle of the chart's
     * reading (`AutoMovieEnginePhysicalJointChart.nearest`) against its free axis's
     * range, a locked axis's, with the turn that reading leaves about it, against
     * zero; a pose the solver admitted then reads within its limits. Otherwise
     * free-axis limits use the wrapped twist projection 2 atan2(q.axis,q.w). Locked
     * coordinates use 2 asin(q.axis), avoiding a false pi error when another free
     * axis is at a half turn. Results are radians; native numerical tolerance
     * belongs to the caller, rather than being subtracted from the measurement.
     */
    function relativeTo(
      parent: IAutoMovieRigidTransform,
      child: IAutoMovieRigidTransform,
    ): IAutoMovieRigidTransform["rotation"] {
      return AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            parent.rotation,
            joint.parentFrame.rotation,
          ),
        ),
        AutoMovieEngineQuaternion.multiply(
          child.rotation,
          joint.childFrame.rotation,
        ),
      );
    }
    if (joint.range !== undefined) {
      const gate: NonNullable<IAutoMoviePhysicalJoint["range"]> = joint.range;
      const inverse: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.inverse(gate.basis);
      const interval: IAutoMovieAngleRange = gate.constraint.swingTwist!.twist;
      const radian: number = Math.PI / 180;
      const readAt: ReturnType<
        typeof AutoMovieEngineSwingTwistRange.prepareRead
      > = AutoMovieEngineSwingTwistRange.prepareRead(gate.frame);
      const radiusAt: ReturnType<
        typeof AutoMovieEngineSwingTwistRange.prepareRadius
      > = AutoMovieEngineSwingTwistRange.prepareRadius(gate.frame);
      const aliasAt: ReturnType<typeof AutoMovieEngineMath.prepareNearestAngleAlias> =
        AutoMovieEngineMath.prepareNearestAngleAlias(interval);
      return (
        parent: IAutoMovieRigidTransform,
        child: IAutoMovieRigidTransform,
      ): IAutoMovieMeasurePhysicalJointLimits.IResult => {
        const own: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            gate.basis,
            AutoMovieEngineQuaternion.normalize(relativeTo(parent, child)),
          ),
          inverse,
        );
        const reading: IAutoMovieSwingTwistRange.IReading = readAt(own);
        const turned: number = aliasAt(reading.twist);
        return [
        {
          axis: "x",
          angle: reading.swing * radian,
          violation:
            Math.max(
              0,
              reading.swing -
                radiusAt(reading.azimuth),
            ) * radian,
        },
        {
          axis: "y",
          angle: turned * radian,
          violation:
            Math.max(0, interval.min - turned, turned - interval.max) * radian,
        },
        { axis: "z", angle: 0, violation: 0 },
      ];
      };
    }
    const ranges: readonly IMeasurePhysicalJointLimitsAxis[] = (
      ["x", "y", "z"] as const
    ).map((axis): IMeasurePhysicalJointLimitsAxis => ({
      axis,
      at: joint.order?.indexOf(axis) ?? -1,
      read: prepareComponent(axis),
      range: joint.axes.find(
        (coordinate: (typeof joint.axes)[number]): boolean =>
          coordinate.axis === axis,
      ),
    }));
    if (joint.order !== undefined) {
      const nearest: (rotation: IAutoMovieQuaternion) => number[] =
        AutoMovieEnginePhysicalJointChart.prepareNearest(joint);
      const compose: (values: readonly number[]) => IAutoMovieQuaternion =
        AutoMovieEnginePhysicalJointChart.prepareCompose(joint.order);
      return (
        parent: IAutoMovieRigidTransform,
        child: IAutoMovieRigidTransform,
      ): IAutoMovieMeasurePhysicalJointLimits.IResult => {
        const unit: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.normalize(relativeTo(parent, child));
        const values: number[] = nearest(unit);
      // What the chart's reading leaves of the rotation turns the locked axes:
      // a locked axis reads its own angle plus that turn's component about it.
        const left: IAutoMovieVector3 = AutoMovieEnginePhysicalRotationVector.log(
          AutoMovieEngineQuaternion.multiply(
            unit,
            AutoMovieEngineQuaternion.inverse(compose(values)),
          ),
        );
        return ranges.map(
        ({
          axis,
          at,
          read,
          range,
        }): IAutoMovieMeasurePhysicalJointLimits.IResult[number] => {
          const angle: number =
            at < 0
              ? 0
              : range
                ? values[at]!
                : values[at]! + read(left);
          return {
            axis,
            angle,
            violation: range
              ? Math.max(0, range.minimum - angle, angle - range.maximum)
              : Math.abs(angle),
          };
        },
      );
      };
    }
    return (
      parent: IAutoMovieRigidTransform,
      child: IAutoMovieRigidTransform,
    ): IAutoMovieMeasurePhysicalJointLimits.IResult => {
      const relative: IAutoMovieRigidTransform["rotation"] = relativeTo(
        parent,
        child,
      );
      const sign: number = relative.w < 0 ? -1 : 1;
      return ranges.map(
      ({
        axis,
        read,
        range,
      }): IAutoMovieMeasurePhysicalJointLimits.IResult[number] => {
        const raw: number = range
          ? 2 * Math.atan2(read(relative), relative.w)
          : 2 * Math.asin(Math.max(-1, Math.min(1, read(relative) * sign)));
        const angle: number = Math.atan2(Math.sin(raw), Math.cos(raw));
        function distance(endpoint: number): number {
          return Math.abs(
            Math.atan2(Math.sin(angle - endpoint), Math.cos(angle - endpoint)),
          );
        }
        return {
          axis,
          angle,
          violation: range
            ? angle >= range.minimum && angle <= range.maximum
              ? 0
              : Math.min(distance(range.minimum), distance(range.maximum))
            : Math.abs(angle),
        };
      },
    );
    };
  }

  /**
   * Measure authored endpoint, separation and bend promises from displayed bone
   * frames. No clinical catalogue, species, actor or screenplay window is
   * selected here. A missing frame, coincident ray or zero-length angle refuses
   * the audit instead of turning an undefined measurement into a passing zero.
   */
  export function prepareMeasurePhysicalMotionConstraint(
    constraint: IAutoMovieMeasurePhysicalMotionConstraint.IConstraint,
  ): (
    states: Readonly<Record<string, IAutoMoviePhysicalSegmentState>>,
    t: number,
  ) => number {
    /*
     * Measure authored endpoint, separation and bend promises from displayed bone
     * frames. No clinical catalogue, species, actor or screenplay window is
     * selected here. A missing frame, coincident ray or zero-length angle refuses
     * the audit instead of turning an undefined measurement into a passing zero.
     */
    function preparePoint(
      anchor: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor,
    ): (
      states: Readonly<Record<string, IAutoMoviePhysicalSegmentState>>,
    ) => IAutoMovieVector3 {
      const { bone } = anchor;
      const source: tagPhysicalMotionAnchor.TaggedPhysicalMotionAnchor =
        tagPhysicalMotionAnchor(anchor);
      function carrier(
        states: Readonly<Record<string, IAutoMoviePhysicalSegmentState>>,
      ): IAutoMoviePhysicalSegmentState {
        const frame: IAutoMoviePhysicalSegmentState | undefined = states[bone];
        if (!frame) throw new Error(`Motion audit point missing: ${bone}`);
        return frame;
      }
      if (source.type === "blend") {
        const { other: name, weight } = source.blend;
        const outside: boolean = weight < 0 || weight > 1;
        return (states): IAutoMovieVector3 => {
          const frame: IAutoMoviePhysicalSegmentState = carrier(states);
          const other: IAutoMoviePhysicalSegmentState | undefined =
            states[name];
          if (!other || outside)
            throw new Error("Invalid motion audit blended point");
          return AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(other.position, frame.position),
              weight,
            ),
          );
        };
      }
      if (source.type === "ray") {
        const { from: name, distance } = source.ray;
        return (states): IAutoMovieVector3 => {
          const frame: IAutoMoviePhysicalSegmentState = carrier(states);
          const from: IAutoMoviePhysicalSegmentState | undefined =
            states[name];
          if (!from || distance < 0)
            throw new Error("Invalid motion audit ray");
          const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            frame.position,
            from.position,
          );
          const length: number = AutoMovieEngineVector3.length(delta);
          if (length <= 0) throw new Error("Degenerate motion audit ray");
          return AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineVector3.scale(delta, distance / length),
          );
        };
      }
      const { localPoint } = source;
      return localPoint
        ? (states): IAutoMovieVector3 => {
            const frame: IAutoMoviePhysicalSegmentState = carrier(states);
            return AutoMovieEngineVector3.add(
              frame.position,
              AutoMovieEngineQuaternion.rotateVector(
                frame.rotation,
                localPoint,
              ),
            );
          }
        : (states): IAutoMovieVector3 => carrier(states).position;
    }
    if (constraint.kind === "goal") {
      const point: ReturnType<typeof preparePoint> = preparePoint(
        constraint.point,
      );
      return (states, t): number =>
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(point(states), constraint.target(t)),
        );
    }
    const fromPoint: ReturnType<typeof preparePoint> = preparePoint(
      constraint.from,
    );
    const toPoint: ReturnType<typeof preparePoint> = preparePoint(
      constraint.to,
    );
    if (constraint.kind === "distance") {
      const horizontal: boolean = constraint.horizontal === true;
      return (states): number => {
        const displacement: IAutoMovieVector3 =
          AutoMovieEngineVector3.subtract(fromPoint(states), toPoint(states));
        return horizontal
          ? Math.hypot(displacement.x, displacement.z)
          : AutoMovieEngineVector3.length(displacement);
      };
    }
    const pivotPoint: ReturnType<typeof preparePoint> = preparePoint(
      constraint.pivot,
    );
    return (states): number => {
      const pivot: IAutoMovieVector3 = pivotPoint(states);
      const a: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        fromPoint(states),
        pivot,
      );
      const b: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        toPoint(states),
        pivot,
      );
      if (
      AutoMovieEngineVector3.length(a) <= 0 ||
      AutoMovieEngineVector3.length(b) <= 0
    )
      throw new Error("Degenerate motion audit angle");
      return (
      Math.PI -
      Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            AutoMovieEngineVector3.dot(a, b) /
              (AutoMovieEngineVector3.length(a) *
                AutoMovieEngineVector3.length(b)),
          ),
        ),
      )
    );
    };
  }

  /**
   * Counter actual downstream gravitational moments through the same bounded
   * joint motors. Joints arrive in postorder, so one mass/first-moment
   * accumulation includes every attachment in linear work. This is feed-forward
   * actuator demand, not an additional unbounded force or a change to any
   * physical mass or gravity.
   */
  export function preparePhysicalGravityTorques(
    profile: IAutoMoviePhysicalProfile,
    order: readonly number[],
    links: readonly IAutoMovieEnginePhysicalBinding.ILink[],
    gravity: IAutoMovieVector3,
  ): (
    segments: readonly AutoMovieEngineXpbdBody[],
  ) => IAutoMoviePhysicalGravityTorques.IResult {
    const joints: readonly IPhysicalGravityTorquesJoint[] = order.map(
      (index: number): IPhysicalGravityTorquesJoint => ({
        index,
        link: links[index]!,
        parentFrame: profile.joints[index]!.parentFrame,
        childFrame: profile.joints[index]!.childFrame,
      }),
    );
    const children: ReadonlySet<number> = new Set(
      links.map(({ child }) => child),
    );
    const root: number = profile.segments.findIndex(
      (_: (typeof profile.segments)[number], index: number): boolean =>
        !children.has(index),
    );
    const masses = profile.segments.map((segment) => segment.mass);
    const subtreeMasses = [...masses];
    const jointMasses = joints.map(({ link }) => {
      const mass: number = subtreeMasses[link.child]!;
      subtreeMasses[link.parent]! += mass;
      return mass;
    });
    return (
      segments: readonly AutoMovieEngineXpbdBody[],
    ): IAutoMoviePhysicalGravityTorques.IResult => {
    /*
     * Counter actual downstream gravitational moments through the same bounded
     * joint motors. Joints arrive in postorder, so one mass/first-moment
     * accumulation includes every attachment in linear work. This is feed-forward
     * actuator demand, not an additional unbounded force or a change to any
     * physical mass or gravity.
     */
      const centers = masses.map((_, index) => segments[index]!.worldCom());
      const moments = masses.map((mass, index) =>
        AutoMovieEngineVector3.scale(centers[index]!, mass),
      );
      const result: IAutoMovieVector3[] = [];
      const rotations: (IAutoMovieQuaternion | undefined)[] = [];
      function rotation(index: number): IAutoMovieQuaternion {
        rotations[index] ??= segments[index]!.rotation();
        return rotations[index]!;
      }
      for (const [place, { index, link, parentFrame, childFrame }] of joints.entries()) {
        const child: AutoMovieEngineXpbdBody = segments[link.child]!;
        const mass: number = jointMasses[place]!;
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          child.translation(),
          AutoMovieEngineQuaternion.rotateVector(
            rotation(link.child),
            childFrame.position,
          ),
        );
        const torque: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.cross(
            AutoMovieEngineVector3.subtract(
              moments[link.child]!,
              AutoMovieEngineVector3.scale(point, mass),
            ),
            gravity,
          ),
          -1,
        );
        result[index] = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            rotation(link.parent),
            parentFrame.rotation,
          ),
        ),
        torque,
      );
        moments[link.parent] = AutoMovieEngineVector3.add(
        moments[link.parent]!,
        moments[link.child]!,
      );
      }
      const moment: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        moments[root]!,
        AutoMovieEngineVector3.scale(centers[root]!, subtreeMasses[root]!),
      );
      return {
        joints: result,
        root: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.cross(moment, gravity),
          -1,
        ),
      };
    };
  }

  /**
   * Read a proximal-to-distal actuator path from an admitted tree. The fixed
   * root has no incoming actuator and is omitted.
   */
  export function physicalJointChain(
    profile: IAutoMoviePhysicalProfile,
    bone: string,
  ): string[] {
    /*
     * Read a proximal-to-distal actuator path from an admitted tree. The fixed root
     * has no incoming actuator and is omitted.
     */
    const chain: string[] = [bone];
    let joint: IAutoMoviePhysicalJoint | undefined = profile.joints.find(
      (candidate: IAutoMoviePhysicalJoint): boolean => candidate.child === bone,
    );
    while (
      joint &&
      profile.joints.some(
        (candidate: IAutoMoviePhysicalJoint): boolean =>
          candidate.child === joint!.parent,
      )
    ) {
      chain.unshift(joint.parent);
      joint = profile.joints.find(
        (candidate: IAutoMoviePhysicalJoint): boolean =>
          candidate.child === joint!.parent,
      );
    }
    return chain;
  }

  /**
   * Effective tracking fraction of one joint motor at one native tick.
   *
   * An explicit per-joint override replaces the body's effort. A joint in a
   * moving recovery limb also takes the balance policy's joint fraction. If
   * the current tick is strictly before the child's softening deadline, the
   * joint effort is further multiplied by the declared compliance fraction.
   */
  export function physicalJointEffort(
    input: IAutoMoviePhysicalJointEffort.IInput,
  ): number {
    const base: number = input.override ?? input.effort;
    const recovery: number = input.recovery ?? 1;
    const compliant: boolean =
      input.softenedEnd !== undefined && input.time < input.softenedEnd;
    return base * recovery * (compliant ? input.compliance : 1);
  }

  /**
   * The bounded quaternion PD command of one joint for the solver's implicit
   * velocity motors.
   *
   * A per-axis positional motor measuring 2 asin(qi) while using the plain
   * joint axis as its Jacobian disagrees under compound rotations. The error is
   * therefore the geodesic rotation vector of target times inverse current, on
   * the short arc. Each axis drives an implicit velocity motor with damping d =
   * (c + k dt) strength-scaled plus passive damping and target speed (k e +
   * c_active w_target + f strength) / d_active+passive, the backward-Euler form
   * of PD with stiffness k = stiffness strength. With positive strength the
   * requested velocity is projected into the joint's limit box for the next
   * substep, read in its chart when it declares one, as the solver limits it.
   * The cap is the axis torque when any gain is active and zero otherwise.
   * Saturation is a demand forecast |d (speed - velocity)| > cap at the
   * command's velocity, before the substeps run.
   */
  export function preparePhysicalJointMotorCommand(
    prepared: Pick<
      IAutoMoviePhysicalJointMotorCommand.IInput,
      "joint" | "timestep"
    >,
  ): (
    input: Omit<
      IAutoMoviePhysicalJointMotorCommand.IInput,
      "joint" | "timestep"
    >,
  ) => IAutoMoviePhysicalJointMotorCommand.IOutput {
    const read = preparePhysicalJointMotorTerms(prepared, false);
    return (input) => read(input).commanded;
  }

  /**
   * Project a motor's requested relative angular velocity onto the linearized
   * native coordinate box for the next substep: each coordinate's rate held
   * between the rates that reach its axis's ends within the substep.
   *
   * The box is read in the coordinates the solver limits the joint in. A joint
   * declaring a sequential chart (`order`) is limited on its chart's angles
   * (`projectPhysicalJointRotation`, `measurePhysicalJointLimits`), so its box
   * is read there, each free axis's rate the rate of its chart angle, as the
   * articulation drives it along the chart's axes (`solveXpbdArticulation`). A
   * compound rotation's independent twist coordinates differ from its chart
   * angles, and a box read in them sees ends the solver does not enforce: a
   * rotation inside its chart box read a fixed angle e past an end would ask e
   * / h of the motor every substep h, a speed growing as h shrinks that no
   * position correction removes, since the solver's velocities follow from its
   * corrected poses alone (Mueller, Macklin, Chentanez, Jeschke and Kim 2020,
   * "Detailed Rigid Body Simulation with Extended Position Based Dynamics",
   * section 3.3, v = dx / h). Otherwise, for theta = 2 atan2(qi, qw), the exact
   * differential includes the other quaternion components; projecting only the
   * named angular-velocity component fails at compound rotations, and eight
   * cyclic half-space passes bound work and preserve already admissible
   * requests. This constrains motor intent, not actual velocities or poses;
   * native constraints and the declared motor torque caps still govern motion.
   *
   * @param current The joint's relative rotation.
   * @param axes Its free axes and their ranges.
   * @param requested The requested relative angular velocity, per axis.
   * @param dt The substep, seconds.
   * @param order The joint's sequential chart, when it declares one.
   * @returns The projected velocity.
   */
  export function prepareProjectPhysicalJointVelocity(
    axes: readonly IAutoMoviePhysicalJointAxis[],
    dt: number,
    order?: readonly IAutoMoviePhysicalJointAxis["axis"][],
  ): (
    current: IAutoMovieQuaternion,
    requested: IAutoMovieVector3,
  ) => IAutoMovieVector3 {
    /*
     * Project a motor's requested relative angular velocity onto the linearized
     * native coordinate box for the next substep: each coordinate's rate held
     * between the rates that reach its axis's ends within the substep.
     *
     * The box is read in the coordinates the solver limits the joint in. A joint
     * declaring a sequential chart (`order`) is limited on its chart's angles
     * (`projectPhysicalJointRotation`, `measurePhysicalJointLimits`), so its box is
     * read there, each free axis's rate the rate of its chart angle, as the
     * articulation drives it along the chart's axes (`solveXpbdArticulation`). A
     * compound rotation's independent twist coordinates differ from its chart
     * angles, and a box read in them sees ends the solver does not enforce: a
     * rotation inside its chart box read a fixed angle e past an end would ask e /
     * h of the motor every substep h, a speed growing as h shrinks that no position
     * correction removes, since the solver's velocities follow from its corrected
     * poses alone (Mueller, Macklin, Chentanez, Jeschke and Kim 2020, "Detailed
     * Rigid Body Simulation with Extended Position Based Dynamics", section 3.3, v
     * = dx / h). Otherwise, for theta = 2 atan2(qi, qw), the exact differential
     * includes the other quaternion components; projecting only the named
     * angular-velocity component fails at compound rotations, and eight cyclic
     * half-space passes bound work and preserve already admissible requests. This
     * constrains motor intent, not actual velocities or poses; native constraints
     * and the declared motor torque caps still govern motion.
     * Parameter current: The joint's relative rotation.
     * Parameter axes: Its free axes and their ranges.
     * Parameter requested: The requested relative angular velocity, per axis.
     * Parameter dt: The substep, seconds.
     * Parameter order: The joint's sequential chart, when it declares one.
     * Returns: The projected velocity.
     */
    if (dt <= 0)
      return (): IAutoMovieVector3 => {
      throw new Error("Invalid physical joint velocity timestep");
    };
    if (order !== undefined) {
      const nearest: (rotation: IAutoMovieQuaternion) => number[] =
        AutoMovieEnginePhysicalJointChart.prepareNearest({ axes, order });
      function prepareClamp(
        name: IAutoMoviePhysicalJointAxis["axis"],
      ): (angles: readonly number[], value: number) => number {
        const axis: IAutoMoviePhysicalJointAxis | undefined = axes.find(
          (candidate): boolean => candidate.axis === name,
        );
        const at: number = order!.indexOf(name);
        if (
          axis === undefined ||
          axis.maximum - axis.minimum >= 2 * Math.PI
        )
          return (_, value) => value;
        const { minimum, maximum } = axis;
        return (angles, value) => {
          const angle: number | undefined = angles[at];
          return angle === undefined
            ? value
            : Math.max(
                (minimum - angle) / dt,
                Math.min((maximum - angle) / dt, value),
              );
        };
      }
      const clampX: ReturnType<typeof prepareClamp> = prepareClamp("x");
      const clampY: ReturnType<typeof prepareClamp> = prepareClamp("y");
      const clampZ: ReturnType<typeof prepareClamp> = prepareClamp("z");
      return (
        current: IAutoMovieQuaternion,
        requested: IAutoMovieVector3,
      ): IAutoMovieVector3 => {
        const angles: number[] = nearest(
          AutoMovieEngineQuaternion.normalize(current),
        );
        return {
          x: clampX(angles, requested.x),
          y: clampY(angles, requested.y),
          z: clampZ(angles, requested.z),
        };
      };
    }
    const freeX: boolean = axes.some((free) => free.axis === "x");
    const freeY: boolean = axes.some((free) => free.axis === "y");
    const freeZ: boolean = axes.some((free) => free.axis === "z");
    const limited: readonly IProjectPhysicalJointVelocityAxis[] = axes
      .filter((axis) => !(axis.maximum - axis.minimum >= 2 * Math.PI))
      .map((axis): IProjectPhysicalJointVelocityAxis => ({
        read: prepareComponent(axis.axis),
        unit: {
          x: axis.axis === "x" ? 1 : 0,
          y: axis.axis === "y" ? 1 : 0,
          z: axis.axis === "z" ? 1 : 0,
        },
        minimum: axis.minimum,
        maximum: axis.maximum,
      }));
    return (
      current: IAutoMovieQuaternion,
      requested: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      const velocity: IAutoMovieVector3 = { ...requested };
      const imaginary: IAutoMovieVector3 = {
        x: current.x,
        y: current.y,
        z: current.z,
      };
      const constraints: IProjectPhysicalJointVelocityConstraint[] = [];
      for (const { read, unit, minimum, maximum } of limited) {
        const component: number = read(imaginary);
        const denominator: number = current.w ** 2 + component ** 2;
        if (denominator < 1e-12) continue;
        const gradient: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(unit, current.w ** 2),
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.cross(imaginary, unit),
                current.w,
              ),
            ),
            AutoMovieEngineVector3.scale(imaginary, component),
          ),
          1 / denominator,
        );
        const angle: number = Math.atan2(
          Math.sin(2 * Math.atan2(component, current.w)),
          Math.cos(2 * Math.atan2(component, current.w)),
        );
        constraints.push({
          gradient: {
            x: freeX ? gradient.x : 0,
            y: freeY ? gradient.y : 0,
            z: freeZ ? gradient.z : 0,
          },
          minimum: (minimum - angle) / dt,
          maximum: (maximum - angle) / dt,
        });
      }
      for (let pass: number = 0; pass < 8; pass++) {
        let changed: boolean = false;
        for (const constraint of constraints) {
          const speed: number = AutoMovieEngineVector3.dot(
            constraint.gradient,
            velocity,
          );
          const allowed: number = Math.max(
            constraint.minimum,
            Math.min(constraint.maximum, speed),
          );
          if (Math.abs(allowed - speed) < 1e-10) continue;
          const correction: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          constraint.gradient,
          (allowed - speed) /
            AutoMovieEngineVector3.dot(constraint.gradient, constraint.gradient),
        );
          velocity.x += correction.x;
          velocity.y += correction.y;
          velocity.z += correction.z;
          changed = true;
        }
        if (!changed) break;
      }
      return velocity;
    };
  }

  /**
   * Prepare the solution of a bounded metre residual for one admitted
   * articulation with fixed pivots and projected joint ranges. The caller
   * supplies the pose and row callbacks in its own bone names.
   */
  export function prepareSolvePhysicalArticulationTargets(
    fixed: Pick<IAutoMovieSolvePhysicalArticulationTargets.IInput, "profile" | "bones">,
  ): (
    moment: Omit<
      IAutoMovieSolvePhysicalArticulationTargets.IInput,
      "profile" | "bones"
    >,
  ) => IAutoMovieSolvePhysicalArticulationTargets.IResult {
    const solve: ReturnType<typeof prepareSolvePhysicalTargetForest> =
      prepareSolvePhysicalTargetForest({
        bones: fixed.bones,
        segments: fixed.profile.segments,
        joints: fixed.profile.joints,
      });
    return (
      moment: Omit<
        IAutoMovieSolvePhysicalArticulationTargets.IInput,
        "profile" | "bones"
      >,
    ): IAutoMovieSolvePhysicalArticulationTargets.IResult => {
      const { targets, residual } = solve({
        iterations: moment.iterations,
        tolerance: moment.tolerance,
        measure: moment.measure,
        linearize: moment.linearize,
        targets: moment.targets,
      });
      return { targets, residual };
    };
  }

  /**
   * Bounded damped least squares on the admitted profile's actual joint frames,
   * its damping adapted to the chain's smallest singular value (Nakamura and
   * Hanafusa 1986; Buss 2004). This changes motor targets, never solved bodies.
   * Each angular update stays inside its source-derived box limit and rotates
   * the complete child subtree. The returned residual explicitly retains an
   * unreachable endpoint goal. Unchanged branches are borrowed; every written
   * pose shell is detached first.
   */
  export function prepareSolvePhysicalChainTarget(
    fixed: Omit<IAutoMovieSolvePhysicalChainTarget.IInput, "targets" | "goal">,
  ): (
    moment: Pick<
      IAutoMovieSolvePhysicalChainTarget.IInput,
      "targets" | "goal"
    >,
  ) => IAutoMovieSolvePhysicalChainTarget.IResult {
    /*
     * Bounded damped least squares on the admitted profile's actual joint frames,
     * its damping adapted to the chain's smallest singular value (Nakamura and
     * Hanafusa 1986; Buss 2004). This changes motor targets, never solved bodies.
     * Each angular update stays inside its source-derived box limit and rotates the
     * complete child subtree. The returned residual explicitly retains an
     * unreachable endpoint goal. Unchanged branches are borrowed; every written
     * pose shell is detached first.
     */
    if (
      fixed.iterations < 1 ||
      fixed.iterations > 64 ||
      fixed.tolerance <= 0 ||
      fixed.chain.length < 2
    )
      return (): IAutoMovieSolvePhysicalChainTarget.IResult => {
      throw new Error("Invalid physical chain target or work budget");
    };
    const endpoint: string = fixed.chain.at(-1)!;
    const seedTurn = {
      x: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 }),
      y: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 }),
      z: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 }),
    };
    const seed: ReturnType<typeof prepareSeedPhysicalChainTarget> =
      prepareSeedPhysicalChainTarget({
        profile: fixed.profile,
        chain: fixed.chain,
        localPoint: fixed.localPoint,
        tolerance: fixed.tolerance,
      });
    const tipOf: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3 =
      AutoMovieEnginePhysics.preparePhysicalSupportPoint(fixed.localPoint);
    const joints: IAutoMoviePhysicalJoint[] = fixed.chain
      .map((bone: string): IAutoMoviePhysicalJoint | undefined =>
        fixed.profile.joints
          .filter(
            (joint: IAutoMoviePhysicalJoint): boolean => joint.child === bone,
          )
          .at(-1),
      )
      .flatMap(
        (
          joint: IAutoMoviePhysicalJoint | undefined,
        ): IAutoMoviePhysicalJoint[] => (joint === undefined ? [] : [joint]),
      )
      .reverse();
    const descendants: string[][] = joints.map(
      (joint: (typeof joints)[number]): string[] => {
        const bones: string[] = [];
        const pending: string[] = [joint.child];
        while (pending.length) {
          const bone: string = pending.pop()!;
          if (bones.includes(bone)) continue;
          bones.push(bone);
          for (const link of fixed.profile.joints)
            if (link.parent === bone) pending.push(link.child);
        }
        return bones;
      },
    );
    const chain: readonly ISolvePhysicalChainTargetJoint[] = joints.map(
      (joint, index): ISolvePhysicalChainTargetJoint => ({
        joint,
        project:
          AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation(joint),
        set: AutoMovieEnginePhysics.prepareSetPhysicalTargetJointRotation(
          joint,
          descendants[index]!,
        ),
        axes: joint.axes
          .filter((axis): boolean => !(axis.maximum <= axis.minimum))
          .map((axis): ISolvePhysicalChainTargetAxis => {
            const unit: IAutoMovieVector3 = {
              x: axis.axis === "x" ? 1 : 0,
              y: axis.axis === "y" ? 1 : 0,
              z: axis.axis === "z" ? 1 : 0,
            };
            return {
              unit,
              turn: AutoMovieEngineQuaternion.prepareAxisAngle(unit),
            };
          }),
      }),
    );
    function gap(
      targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
      goal: IAutoMovieVector3,
    ): number {
      return AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(tipOf(targets[endpoint]!), goal),
      );
    }
    // A rotation about one free axis can create a locked quaternion coordinate
    // or move another free coordinate outside its box. Admit all of them.
    function rotated(
      targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
      { joint, project, set }: ISolvePhysicalChainTargetJoint,
      turn: IAutoMovieQuaternion,
    ): Record<string, IAutoMovieRigidTransform> {
      const parent: IAutoMovieRigidTransform = targets[joint.parent]!;
      const child: IAutoMovieRigidTransform = targets[joint.child]!;
      const frame: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
          parent.rotation,
          joint.parentFrame.rotation,
        );
      const relative: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(frame),
          AutoMovieEngineQuaternion.multiply(
            child.rotation,
            joint.childFrame.rotation,
          ),
        );
      return set(
        targets,
        project(AutoMovieEngineQuaternion.multiply(turn, relative)),
      );
    }
    return (
      moment: Pick<
        IAutoMovieSolvePhysicalChainTarget.IInput,
        "targets" | "goal"
      >,
    ): IAutoMovieSolvePhysicalChainTarget.IResult => {
      let targets: Record<string, IAutoMovieRigidTransform> = {
        ...moment.targets,
      };
    // A goal already within tolerance is met: the straight-chain seed is not
    // run for it. Near a straight chain the exact two-bone answer to a gap d
    // is a bend of sqrt(2 d / length), so seeding a sub-tolerance gap would
    // turn rounding-sized residuals into a large joint step.
      let residual: number = gap(targets, moment.goal);
      if (residual > fixed.tolerance) {
      // The seed reads the targets its own turns moved.
        const seeded: Record<string, IAutoMovieRigidTransform> = targets;
        seed({
          targets: seeded,
          goal: moment.goal,
          rotate: (joint, axis, request): void => {
            Object.assign(
              seeded,
              rotated(
                seeded,
                chain[joints.indexOf(joint)]!,
                seedTurn[axis.axis]((request * 180) / Math.PI),
              ),
            );
          },
        });
        residual = gap(targets, moment.goal);
      }
      for (
      let iteration: number = 0;
      iteration < fixed.iterations && residual > fixed.tolerance;
      iteration++
    ) {
      // One damped least-squares step over every free coordinate of the chain
      // (Buss 2004, "Introduction to Inverse Kinematics with Jacobian Transpose,
      // Pseudoinverse and Damped Least Squares methods", Section 5): each
      // column is the axis's world direction crossed with the endpoint's lever
      // from its pivot, and dtheta = J^T (J J^T + lambda^2 I)^-1 r. The damping
      // follows the smallest singular value sigma (Nakamura and Hanafusa 1986,
      // "Inverse kinematic solutions with singularity robustness for robot
      // manipulator control", eq. 26): zero while sigma >= epsilon, else
      // lambda_max^2 (1 - (sigma / epsilon)^2), so a straightening chain whose
      // stretch row vanishes still steps along it instead of stalling.
        const tip: IAutoMovieVector3 = tipOf(targets[endpoint]!);
        const error: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          moment.goal,
          tip,
        );
        const columns: ISolvePhysicalChainTargetColumn[] = [];
        let scale: number = 0;
        for (const link of chain) {
          const { joint } = link;
          const parent: IAutoMovieRigidTransform = targets[joint.parent]!;
          const frame: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEngineQuaternion.multiply(
            parent.rotation,
            joint.parentFrame.rotation,
          );
          const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            parent.position,
            AutoMovieEngineQuaternion.rotateVector(
              parent.rotation,
              joint.parentFrame.position,
            ),
          );
          const lever: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            tip,
            pivot,
          );
          scale = Math.max(scale, AutoMovieEngineVector3.length(lever));
          for (const { unit, turn } of link.axes) {
            const direction: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(frame, unit);
            columns.push({
              link,
              turn,
              column: AutoMovieEngineVector3.cross(direction, lever),
            });
          }
        }
        if (columns.length === 0 || scale <= 0) break;
        const m: number[][] = [0, 1, 2].map((i: number): number[] =>
        [0, 1, 2].map((j: number): number =>
          columns.reduce(
            (sum: number, entry): number =>
              sum +
              AutoMovieEngineVector3.component(entry.column, i) *
                AutoMovieEngineVector3.component(entry.column, j),
            0,
          ),
        ),
      );
        const sigma: number = Math.sqrt(Math.max(0, smallestEigenvalue(m)));
        const epsilon: number = DAMPING_THRESHOLD * scale;
        const lambda: number =
        sigma >= epsilon
          ? 0
          : DAMPING_MAXIMUM * scale * Math.sqrt(1 - (sigma / epsilon) ** 2);
        for (let i: number = 0; i < 3; i++) {
          const row: number[] = m[i]!;
          row[i] = row[i]! + lambda * lambda;
        }
        const y: IAutoMovieVector3 | undefined = solve3(m, error);
        if (!y) break;
        const steps: number[] = columns.map((entry): number =>
          AutoMovieEngineVector3.dot(entry.column, y),
        );
        const largest: number = Math.max(...steps.map(Math.abs));
        const shrink: number = largest > MAXIMUM_STEP
          ? MAXIMUM_STEP / largest
          : 1;
        for (const [i, { link, turn }] of columns.entries())
        targets = rotated(
          targets,
          link,
          turn((steps[i]! * shrink * 180) / Math.PI),
        );
        residual = gap(targets, moment.goal);
      }
      return { targets, residual };
    };
  }

  /**
   * Damped least-squares target update with an active set at box boundaries.
   * Re-solve on free columns when a bound coordinate requests outward travel;
   * clipping a complete unconstrained step can otherwise stall every
   * coordinate. SVD acts on the original design. Bounds constrain the search
   * direction and the nonlinear caller still owns backtracking and actual
   * residual admission.
   */
  export function solvePhysicalTargetStep(
    input: IAutoMovieSolvePhysicalTargetStep.IInput,
  ): number[] {
    /*
     * Damped least-squares target update with an active set at box boundaries.
     * Re-solve on free columns when a bound coordinate requests outward travel;
     * clipping a complete unconstrained step can otherwise stall every coordinate.
     * SVD acts on the original design. Bounds constrain the search direction and
     * the nonlinear caller still owns backtracking and actual residual admission.
     */
    if (
      !input.errors.length ||
      input.columns.length !== input.coordinates.length ||
      input.columns.length > 64 ||
      input.damping <= 0 ||
      input.columns.some(
        (column: readonly number[]): boolean =>
          column.length !== input.errors.length,
      ) ||
      input.coordinates.some(
        (coordinate: {
          value: number;
          minimum: number;
          maximum: number;
        }): boolean =>
          coordinate.minimum > coordinate.maximum ||
          coordinate.value < coordinate.minimum ||
          coordinate.value > coordinate.maximum,
      )
    )
      throw new Error("Invalid bounded physical target step");
    let free: number[] = input.coordinates
      .map((_: unknown, index: number): number => index)
      .filter(
        (index: number): boolean =>
          input.coordinates[index]!.minimum < input.coordinates[index]!.maximum &&
          input.columns[index]!.some((value: number): boolean => value !== 0),
      );
    const rows: number[] = input.errors
      .map((_: number, row: number): number => row)
      .filter((row: number): boolean =>
        input.columns.some(
          (column: readonly number[]): boolean => column[row] !== 0,
        ),
      );
    const delta: number[] = input.coordinates.map((): number => 0);
    for (
      let pass: number = 0;
      pass <= input.coordinates.length && free.length;
      pass++
    ) {
      delta.fill(0);
      const design: number[][] = rows.map((row: number): number[] =>
        free.map((index: number): number => input.columns[index]![row]!),
      );
      const decomposition: IAutoMovieSingularDecomposition =
        AutoMovieEngineMath.decomposeSingularMatrix(
          design,
          AutoMovieEnginePhysicalSingularBudget.DEFAULTS,
        );
      for (let column: number = 0; column < free.length; column++) {
        const singular: number = decomposition.singularValues[column]!;
        const projection: number = decomposition.leftColumns[column]!.reduce(
          (sum: number, component: number, row: number): number =>
            sum + component * input.errors[rows[row]!]!,
          0,
        );
        const coefficient: number =
          (-singular * projection) / (singular * singular + input.damping ** 2);
        for (let index: number = 0; index < free.length; index++)
          delta[free[index]!] =
            delta[free[index]!]! +
            decomposition.rightColumns[column]![index]! * coefficient;
      }
      const retained: number[] = free.filter((index: number): boolean => {
        const coordinate: (typeof input.coordinates)[number] =
          input.coordinates[index]!;
        const tolerance: number =
          32 * Number.EPSILON * Math.max(1, Math.abs(coordinate.value));
        return (
          (coordinate.value - coordinate.minimum > tolerance ||
            delta[index]! >= 0) &&
          (coordinate.maximum - coordinate.value > tolerance ||
            delta[index]! <= 0)
        );
      });
      if (retained.length === free.length) return delta;
      free = retained;
    }
    return delta.fill(0);
  }

  /**
   * Both relationship populations share identities, residual rows and
   * articulated coordinate budgets before solver allocation.
   */
  export function admitPhysicalContactBindings(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    body: IAutoMoviePhysicalSimulationInput.IBody,
    bindings: IAutoMoviePhysicalContactBinding[] | undefined,
    pointBounds?: IAutoMoviePhysicalPointBound[],
  ): void {
    const admission = preparePhysicalContactBindingAdmission(input.bodies);
    admission.forBody(body, !!(bindings?.length || pointBounds?.length))(
      bindings,
      pointBounds,
    );
  }

  /**
   * Admit shared support geometry before tracking or recovery can dereference a
   * carrier.
   */
  export function admitPhysicalSupportPattern(
    profile: IAutoMoviePhysicalProfile,
    pattern: IAutoMovieFootfallPattern,
    stepping: boolean,
  ): void {
    /*
     * Admit shared support geometry before tracking or recovery can dereference a
     * carrier.
     */
    const known: string[] = profile.segments.map(
      (segment: IAutoMoviePhysicalSegment): string => segment.bone,
    );
    function names(values: string[]): boolean {
      return (
        values.every(
          (bone: string, index: number): boolean =>
            values.indexOf(bone) === index && known.includes(bone),
        )
      );
    }
    if (
      !pattern.id.trim() ||
      !pattern.limbs.length ||
      pattern.minimumSupports < 0 ||
      pattern.minimumSupports > pattern.limbs.length - (stepping ? 1 : 0)
    )
      throw new Error("Invalid physical support pattern");
    for (const [index, limb] of pattern.limbs.entries()) {
      if (
        !known.includes(limb.bone) ||
        pattern.limbs
          .slice(0, index)
          .some((earlier): boolean => earlier.bone === limb.bone) ||
        !names(limb.chain) ||
        !limb.chain.length ||
        limb.chain.at(-1) !== limb.bone ||
        limb.chain.some(
          (bone: string, index: number): boolean =>
            index > 0 &&
            !profile.joints.some(
              (joint: IAutoMoviePhysicalJoint): boolean =>
                joint.parent === limb.chain[index - 1] && joint.child === bone,
            ),
        ) ||
        (limb.contacts !== undefined && !names(limb.contacts))
      )
        throw new Error("Invalid physical support carrier or chain");

      if (limb.reach) {
        const root: number = limb.chain.indexOf(limb.reach.root);
        if (
          root < 0 ||
          limb.chain.indexOf(limb.reach.middle) !== root + 1 ||
          limb.chain.indexOf(limb.reach.tip) !== root + 2
        )
          throw new Error("Invalid physical two-link support reach");
      }
      if (limb.floorPoints !== undefined) {
        if (limb.floorPoints.length > 64)
          throw new Error("Invalid physical support-plane witnesses");
        for (const point of limb.floorPoints)
          if (
            !known.includes(point.bone) ||
            !(limb.contacts ?? [limb.bone]).includes(point.bone)
          )
            throw new Error("Invalid physical support-plane witness carrier");
      }
      if (
        limb.phase < 0 ||
        limb.phase >= 1 ||
        limb.duty < 0 ||
        limb.duty > 1 ||
        !limb.stride.length
      )
        throw new Error("Invalid physical support timing or stride");
      for (const [index, sample] of limb.stride.entries())
        if (
          sample.speed < 0 ||
          sample.length <= 0 ||
          (index > 0 && sample.speed <= limb.stride[index - 1]!.speed)
        )
          throw new Error("Invalid physical support stride samples");
    }
  }

  /**
   * Record the rigid contacts the world's last step solved, one receipt sample
   * per touching collider pair, in the world's canonical pair order
   * (`AutoMovieEngineXpbdWorld.manifolds`: creation order of the first
   * collider, then of the second).
   *
   * A manifold's impulse is the sum of the normal impulses the step applied at
   * its patch points, newton seconds over the substep; its separation is the
   * least end-of-step separation of those points, metres; its point is the
   * first patch point's witness midpoint; its normal points from the first
   * collider toward the second. A manifold that received no positive impulse,
   * or whose points all ended separated, records nothing. Sensor overlaps are
   * not manifolds; the compliant law reads them. Pairs of one scene body's own
   * colliders and colliders the binding does not identify are skipped. A body
   * in exaggerated mode then receives the extra share `(gain - 1)` of the
   * impulse its side took, at the same point, so its response is the declared
   * multiple of the solved one; a share whose Float64 product overflows throws
   * instead of giving the body an infinite velocity.
   *
   * @param world The world with its bound colliders.
   * @param input The admitted simulation input; its bodies' modes and rate.
   * @param bound The world's binding: collider identities and segment bodies.
   * @param record The prepared recorder shared by the simulation's contacts.
   * @returns A reader of the last step's contacts at a cache second, updating
   *   the run, open and touched receipts.
   */
  export function prepareCollectPhysicalContacts(
    world: AutoMovieEngineXpbdWorld,
    input: IAutoMoviePhysicalSimulationInput.IInput,
    bound: IAutoMovieEnginePhysicalBinding,
    record = prepareRecordPhysicalContact(bound.colliders),
  ): (
    t: number,
    contacts: IAutoMovieContactReceipt[],
    active: IAutoMovieContactReceipt[],
    found: IAutoMovieContactReceipt[],
  ) => void {
    const dt: number = 1 / input.rate;
    // The exaggeration of each collider's body, by the collider's handle.
    const gains: readonly (number | undefined)[] = bound.colliders.map(
      (
        identity: IAutoMovieContactReceipt["a"] | undefined,
      ): number | undefined => {
        const policy: IAutoMoviePerformanceMode | undefined = input.bodies.find(
          (candidate: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
            candidate.id === identity?.body,
        )?.mode;
        return policy?.kind === "exaggerated" ? policy.impulse - 1 : undefined;
      },
    );
    return (
      t: number,
      contacts: IAutoMovieContactReceipt[],
      active: IAutoMovieContactReceipt[],
      found: IAutoMovieContactReceipt[],
    ): void => {
      for (const manifold of world.manifolds()) {
        const a: IAutoMovieContactReceipt["a"] | undefined = bound.colliders[
          manifold.a.handle
        ];
        const b: IAutoMovieContactReceipt["a"] | undefined = bound.colliders[
          manifold.b.handle
        ];
        if (!a || !b || a.body === b.body || manifold.points.length === 0) continue;
        let impulse: number = 0;
        let separation: number = Infinity;
        for (const point of manifold.points) {
          impulse += point.impulse;
          separation = Math.min(separation, point.separation);
        }
        if (impulse <= 0 || separation > 0) continue;
        const point: IAutoMovieVector3 = manifold.points[0]!.point;
        const normal: IAutoMovieVector3 = manifold.normal;
        record(manifold.a.handle, manifold.b.handle, {
          time: t,
          dt,
          point,
          normal,
          impulse,
          separation,
          contacts,
          active,
          found,
        });

        // The first collider took -impulse along the normal, the second +impulse.
        for (const [collider, sign] of [
          [manifold.a, -1],
          [manifold.b, 1],
        ] as const) {
          const gain: number | undefined = gains[collider.handle];
          if (gain === undefined) continue;
          const extra: number = sign * impulse * gain;
          collider
            .parent()
            .applyImpulseAtPoint(
              AutoMovieEngineVector3.scale(normal, extra),
              point,
            );
        }
      }
    };
  }

  /**
   * Compile contact-driven spray through the existing effect stream and
   * sampler. Colour, accumulation and physical coefficients belong to the
   * provider or production; Engine has no skin, coat, blood or species preset.
   * Each stream seed/digest covers actual contact bytes and its complete
   * recipe. Kinematic callers must explicitly supply their formula-derived
   * impulse estimate.
   */
  export function compileImpactEffects(
    input: IAutoMovieCompileImpactEffects.IInput,
  ): IAutoMovieCompiledEffect[] {
    /*
     * Compile contact-driven spray through the existing effect stream and sampler.
     * Colour, accumulation and physical coefficients belong to the provider or
     * production; Engine has no skin, coat, blood or species preset. Each stream
     * seed/digest covers actual contact bytes and its complete recipe. Kinematic
     * callers must explicitly supply their formula-derived impulse estimate.
     */
    if (
      input.end <= 0 ||
      input.fixedStepDuration <= 0 ||
      input.particlesPerImpulse <= 0 ||
      input.speedPerImpulse <= 0
    )
      throw new Error("Invalid impact-effect time, emission or velocity scale");
    if (
      input.maximumEffects <= 0 ||
      input.recipe.budget.maxParticles <= 0 ||
      input.recipe.budget.maxParticles > 4096
    )
      throw new Error("Invalid contact-effect stream or particle budget");
    const events: IAutoMovieContactReceipt[] = input.contacts.flatMap(
      (receipt: IAutoMovieContactReceipt): IAutoMovieContactReceipt[] =>
        AutoMovieEnginePhysics.prepareSamplePhysicalContactEvents(receipt)().map(
          (event: IAutoMovieContactReceipt): IAutoMovieContactReceipt =>
            receipt.source === "solver" && receipt.samples !== undefined
              ? { ...event, id: `${receipt.id}@${event.start}` }
              : event,
        ),
    );
    if (events.length > input.maximumEffects)
      throw new Error("Contact-effect stream budget exceeded");
    return events.flatMap(
      (receipt: IAutoMovieContactReceipt): IAutoMovieCompiledEffect[] => {
        const impulse: number | undefined =
          receipt.source === "solver"
            ? receipt.impulse!
            : input.geometricImpulses[receipt.id];
        if (impulse === undefined || impulse < 0)
          throw new Error(
            `Impact effect requires a measured or formula impulse for ${receipt.id}`,
          );
        if (impulse === 0 || receipt.start >= input.end) return [];
        if (receipt.separation > 0 || receipt.start < 0)
          throw new Error(`Impact effect refuses non-contact ${receipt.id}`);
        const recipe: IAutoMovieEffectRecipe = structuredClone(input.recipe);
        recipe.kind = "spray";
        recipe.emission = {
          rate: 0,
          burst: Math.min(
            recipe.budget.maxParticles,
            Math.max(1, Math.ceil(impulse * input.particlesPerImpulse)),
          ),
          duration: input.fixedStepDuration,
        };
        const speed: number = impulse * input.speedPerImpulse;
        recipe.motion.wind = {
          x: -receipt.normal.x * speed,
          y: -receipt.normal.y * speed + input.upwardFraction * speed,
          z: -receipt.normal.z * speed,
        };
        const seedDigest: string = AutoMovieEngineRenderTarget.autoMovieRenderDigest(
          AutoMovieEngineCanonicalJson.canonicalize({
            protocol: "automovie.contact-effect.v1",
            id: receipt.id,
            source: receipt.source,
            a: receipt.a,
            b: receipt.b,
            seconds: receipt.start,
            point: receipt.point,
            normal: receipt.normal,
            impulse,
            recipe,
          }),
        );
        const zone: string = `contact:${receipt.id}`;
        return AutoMovieEngineEffect.materializeCompiledEffects({
          type: "film",
          world: {
            effectRecipes: [recipe],
            effectZones: [
              {
                id: zone,
                recipe: recipe.id,
                bounds: { min: { ...receipt.point }, max: { ...receipt.point } },
                seed: Number.parseInt(seedDigest.slice(7, 20), 16),
              },
            ],
          },
          seedOwner: { production: "contact-performance", film: seedDigest },
          fixedStepSeconds: input.fixedStepDuration,
          cues: [
            {
              id: `impact:${receipt.id}:${recipe.id}`,
              zone,
              start: receipt.start,
              end: input.end,
              intensity: { from: 1, to: 1 },
              event: receipt.id,
            },
          ],
        });
      },
    );
  }

  /**
   * Allocate a requested floating-base wrench at actual floor points.
   * Unilateral normal forces and the inscribed |fx|+|fz|<=mu*fy pyramid imply
   * Coulomb friction even for diagonal demand. Moments use each actual lever,
   * including yaw. Caron et al. 2015, Eqs.2–7, distinguish these conditions
   * from CoP alone. This bounded virtual-model allocation is not full inverse
   * dynamics: native constraints and motor caps still determine the actual
   * response. Returned wrench residuals expose infeasible demand rather than
   * inventing support.
   */
  export function distributePhysicalSupportWrench(
    input: IAutoMovieDistributePhysicalSupportWrench.IInput,
  ): IAutoMovieDistributePhysicalSupportWrench.IResult {
    /*
     * Allocate a requested floating-base wrench at actual floor points. Unilateral
     * normal forces and the inscribed |fx|+|fz|<=mu*fy pyramid imply Coulomb
     * friction even for diagonal demand. Moments use each actual lever, including
     * yaw. Caron et al. 2015, Eqs.2–7, distinguish these conditions from CoP alone.
     * This bounded virtual-model allocation is not full inverse dynamics: native
     * constraints and motor caps still determine the actual response. Returned
     * wrench residuals expose infeasible demand rather than inventing support.
     */
    if (
      input.maximumForce < 0 ||
      input.points.length > 1024 ||
      input.points.some(
        (point: (typeof input.points)[number]): boolean => point.friction < 0,
      )
    )
      throw new Error("Invalid support wrench allocation");
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    if (!input.points.length || input.maximumForce === 0)
      return {
        forces: [],
        force: zero,
        torque: zero,
        residual: { force: { ...input.force }, torque: { ...input.torque } },
      };
    const levers: IAutoMovieVector3[] = input.points.map(
      (point: (typeof input.points)[number]): IAutoMovieVector3 =>
        AutoMovieEngineVector3.subtract(point.point, input.origin),
    );
    const length: number = Math.max(
      Number.EPSILON,
      ...levers.map(AutoMovieEngineVector3.length),
    );
    const scale: number = Math.max(
      1,
      AutoMovieEngineVector3.length(input.force),
      AutoMovieEngineVector3.length(input.torque) / length,
    );
    const size: number = input.points.length * 3;
    const rows: IAutoMovieQuadraticRow[] = [];
    const axes: ("x" | "y" | "z")[] = ["x", "y", "z"];
    const design: number[][] = Array.from({ length: 6 }, (): number[] =>
      new Array<number>(size).fill(0),
    );
    for (const [index, contact] of input.points.entries()) {
      for (const [axis, name] of axes.entries()) {
        design[axis]![3 * index + axis] = 1;
        const direction: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
        direction[name] = 1;
        const moment: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.cross(levers[index]!, direction),
          1 / length,
        );
        for (const [row, coordinate] of axes.entries())
          design[3 + row]![3 * index + axis] = moment[coordinate];
      }
      rows.push({
        indices: [3 * index + 1],
        weights: [1],
        lower: 0,
        upper: null,
      });
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          rows.push({
            indices: [3 * index, 3 * index + 1, 3 * index + 2],
            weights: [x, -contact.friction, z],
            lower: null,
            upper: 0,
          });
    }
    rows.push({
      indices: input.points.map(
        (_: unknown, index: number): number => 3 * index + 1,
      ),
      weights: input.points.map((): number => 1),
      lower: 0,
      upper: input.maximumForce / scale,
    });
    const desired: number[] = [
      ...axes.map((axis: "x" | "y" | "z"): number => input.force[axis] / scale),
      ...axes.map(
        (axis: "x" | "y" | "z"): number => input.torque[axis] / (length * scale),
      ),
    ];
    for (const [index, coefficients] of design.entries())
      rows.push({
        indices: [
          ...coefficients.map((_: number, column: number): number => column),
          size + index,
        ],
        weights: [...coefficients, -1],
        lower: desired[index]!,
        upper: desired[index]!,
      });

    // Each support's moment about its own points' centroid, one auxiliary
    // variable per axis: the contact wrench split into its resultant and its
    // moment about the contact (Caron, Pham and Nakamura 2015, eq. 2). A
    // support pressing its load off its centre moves its centre of pressure
    // toward its edge, where any realization error tips it; penalizing that
    // moment like the forces carries the requested moment by the load shared
    // between supports first.
    const supports: number[][] = [
      ...input.points.map(
        (point: (typeof input.points)[number]): string => point.bone,
      ),
    ]
      .filter((bone, index, list) => list.indexOf(bone) === index)
      .map((bone: string): number[] =>
      input.points
        .map((point: (typeof input.points)[number], index: number): number =>
          point.bone === bone ? index : -1,
        )
        .filter((index: number): boolean => index >= 0),
    );
    supports.forEach((members: number[], group: number): void => {
      const centroid: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        members.reduce(
          (sum: IAutoMovieVector3, index: number): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(sum, input.points[index]!.point),
          { x: 0, y: 0, z: 0 },
        ),
        1 / members.length,
      );
      for (const [row, coordinate] of axes.entries()) {
        const indices: number[] = [];
        const weights: number[] = [];
        for (const index of members)
          for (const [axis, name] of axes.entries()) {
            const direction: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
            direction[name] = 1;
            indices.push(3 * index + axis);
            weights.push(
              AutoMovieEngineVector3.cross(
                AutoMovieEngineVector3.subtract(
                  input.points[index]!.point,
                  centroid,
                ),
                direction,
              )[coordinate] / length,
            );
          }
        rows.push({
          indices: [...indices, size + 6 + 3 * group + row],
          weights: [...weights, -1],
          lower: 0,
          upper: 0,
        });
      }
    });

    // Dimensionless wrench error is primary; sqrt(machine epsilon) provides a
    // small explicit penalty on the forces and on each support's own moment to
    // select among redundant contact forces. Its resulting wrench bias remains
    // measured in the returned SI residual.
    const result: IAutoMovieSolveQuadraticProgram.IResult =
      AutoMovieEngineMath.solveQuadraticProgram({
        diagonal: [
          ...new Array<number>(size).fill(Math.sqrt(Number.EPSILON)),
          ...new Array<number>(6).fill(1),
          ...new Array<number>(3 * supports.length).fill(
            Math.sqrt(Number.EPSILON),
          ),
        ],
        linear: new Array<number>(size + 6 + 3 * supports.length).fill(0),
        rows,
      });
    if (result.status !== 1 || result.maximumViolation > 1e-6)
      throw new Error(
        `Support wrench solve failed: ${result.status}/${result.maximumViolation}`,
      );
    const forces: IDistributePhysicalSupportWrenchForce[] = input.points.map(
      (
        point: (typeof input.points)[number],
        index: number,
      ): {
        bone: string;
        point: IAutoMovieVector3;
        force: IAutoMovieVector3;
        friction: number;
      } => {
        const force: IAutoMovieVector3 = {
          x: result.primal[3 * index]! * scale,
          y: Math.max(0, result.primal[3 * index + 1]! * scale),
          z: result.primal[3 * index + 2]! * scale,
        };
        const tangent: number = Math.abs(force.x) + Math.abs(force.z);
        const ratio: number =
          tangent > 0 ? Math.min(1, (point.friction * force.y) / tangent) : 1;
        force.x *= ratio;
        force.z *= ratio;
        return { ...point, force };
      },
    );

    // A native optimization tolerance does not authorize a negative normal force
    // or friction violation. Project its rounding error before measuring SI merit.
    const normal: number = forces.reduce(
      (sum: number, point: (typeof forces)[number]): number =>
        sum + point.force.y,
      0,
    );
    if (normal > input.maximumForce)
      for (const contact of forces)
        contact.force = AutoMovieEngineVector3.scale(
          contact.force,
          input.maximumForce / normal,
        );
    const force: IAutoMovieVector3 = forces.reduce(
      (
        sum: IAutoMovieVector3,
        point: (typeof forces)[number],
      ): IAutoMovieVector3 => AutoMovieEngineVector3.add(sum, point.force),
      { ...zero },
    );
    const torque: IAutoMovieVector3 = forces.reduce(
      (
        sum: IAutoMovieVector3,
        point: (typeof forces)[number],
      ): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          sum,
          AutoMovieEngineVector3.cross(
            AutoMovieEngineVector3.subtract(point.point, input.origin),
            point.force,
          ),
        ),
      { ...zero },
    );
    return {
      forces,
      force,
      torque,
      residual: {
        force: AutoMovieEngineVector3.subtract(input.force, force),
        torque: AutoMovieEngineVector3.subtract(input.torque, torque),
      },
    };
  }

  /**
   * Bridge an {@link IAutoMovieImpact}'s impulse to a recoil
   * {@link IAutoMovieRecoilPush}: the missing consumer between collision
   * response and flinch. The impulse magnitude (N·s) scaled by
   * `gainDegPerImpulse` becomes the `flexion` the struck body yields;
   * {@link impactRecoil} then bounds that push by joint ROM and spreads it down
   * the chain. Kept deliberately simple (one dominant flexion axis): it is an
   * AI hint, not a solved contact response.
   */
  export function impulseToRecoilPush(
    impulse: IAutoMovieVector3,
    gainDegPerImpulse: number,
  ): IAutoMovieRecoilPush {
    /*
     * Bridge an IAutoMovieImpact's impulse to a recoil
     * IAutoMovieRecoilPush: the missing consumer between collision response
     * and flinch. The impulse magnitude (N·s) scaled by `gainDegPerImpulse` becomes
     * the `flexion` the struck body yields; impactRecoil then bounds that
     * push by joint ROM and spreads it down the chain. Kept deliberately simple
     * (one dominant flexion axis): it is an AI hint, not a solved contact
     * response.
     */
    if (gainDegPerImpulse < 0)
      throw new RangeError(
        `recoil push gain must be >= 0, but was ${gainDegPerImpulse}`,
      );
    return {
      flexion: AutoMovieEngineVector3.length(impulse) * gainDegPerImpulse,
    };
  }

  /**
   * Resolve only provider-declared overlapping pivot neighbours, never all self
   * contact.
   */
  export function prepareIsPhysicalPairExcluded(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    bound: IAutoMovieEnginePhysicalBinding,
  ): (first: number, second: number) => boolean {
    const owners: readonly (
      | IAutoMoviePhysicalSimulationInput.IBody
      | undefined
    )[] = bound.colliders.map((identity) =>
      input.bodies.find(
        (body: (typeof input.bodies)[number]): boolean =>
          body.id === identity?.body,
      ),
    );
    return (first: number, second: number): boolean => {
    /*
     * Resolve only provider-declared overlapping pivot neighbours, never all self
     * contact.
     */
      const a: IAutoMovieContactReceipt["a"] | undefined =
      bound.colliders[first];
      const b: IAutoMovieContactReceipt["a"] | undefined =
      bound.colliders[second];
      return (
      !!a &&
      !!b &&
      a.body === b.body &&
      AutoMovieEnginePhysics.isPhysicalProfilePairExcluded(
        owners[first]!.profile,
        a.bone,
        b.bone,
      )
    );
    };
  }

  /**
   * Shared self-contact exclusions for native filtering, goal fitting and
   * audit. Same owners, direct joint neighbours and declared overlapping pivot
   * regions cannot collide with themselves.
   */
  export function isPhysicalProfilePairExcluded(
    profile: IAutoMoviePhysicalProfile,
    a: string,
    b: string,
  ): boolean {
    /*
     * Shared self-contact exclusions for native filtering, goal fitting and audit.
     * Same owners, direct joint neighbours and declared overlapping pivot regions
     * cannot collide with themselves.
     */
    return (
      a === b ||
      profile.joints.some(
        (joint: IAutoMoviePhysicalJoint): boolean =>
          (joint.parent === a && joint.child === b) ||
          (joint.parent === b && joint.child === a),
      ) ||
      (profile.collisionExclusions?.some(
        (
          pair: NonNullable<
            IAutoMoviePhysicalProfile["collisionExclusions"]
          >[number],
        ): boolean =>
          (pair.a === a && pair.b === b) || (pair.a === b && pair.b === a),
      ) ??
        false)
    );
  }

  /**
   * Prepare one body's relationship witnesses. Same-body endpoints follow the
   * candidate and outside receivers read the original actual snapshot.
   */
  export function physicalContactBindingRows(
    input: IAutoMoviePhysicalContactBindingRows.IInput,
  ): IAutoMoviePhysicalContactBindingRows.IResult {
    /*
     * Prepare one body's relationship witnesses. Same-body endpoints follow the
     * candidate and outside receivers read the original actual snapshot.
     */
    return preparePhysicalContactBindingRows(
      input,
      (body: string, bone: string): IPhysicalContactPoseReference => {
        if (body === input.body)
          return {
            key: bone,
            read: (poses: IAutoMoviePoses): IAutoMovieRigidTransform =>
              poses[bone]!,
          };
        const pose: IAutoMovieRigidTransform = input.actual[body]![bone]!;
        return { read: (): IAutoMovieRigidTransform => pose };
      },
    );
  }

  /**
   * Preserve original enabled endpoint promises and explicitly stationary
   * support patches. Recovery goals come from the declared trajectory, never an
   * unmet fitted pose; moving or reserved endpoints retain XYZ without a
   * planted-plane claim.
   */
  export function preparePhysicalContactSupportGoals(
    body: IAutoMoviePhysicalSimulationInput.IBody,
    floor: number,
    tolerance: number,
    rate: number,
  ): (
    target: IAutoMoviePhysicalSimulationInput.ITarget,
    t: number,
    step: number,
    state?: IAutoMoviePhysicalRecoveryState,
  ) => IAutoMoviePhysicalContactSupportRows.ISupport[] {
    const balance: IAutoMovieFootfallPattern | undefined =
      body.balance?.pattern;
    const tracked: IAutoMovieFootfallPattern | undefined =
      body.supportTracking?.pattern;
    const names: string[] = [balance, tracked].flatMap((pattern) =>
      (pattern?.limbs ?? []).map(supportIdentity),
    );
    function preparePattern(
      pattern: IAutoMovieFootfallPattern | undefined,
    ): readonly IPhysicalContactSupportGoalsPattern[] {
      if (pattern === undefined) return [];
      return [
        {
          pattern,
          compute: AutoMovieEnginePhysicalRecoverySupportGoals.prepareCompute(
            body,
            pattern,
          ),
          balanced: pattern === balance,
          limbs: pattern.limbs.map((limb): IPhysicalContactSupportGoalsLimb => {
            const contacts: readonly string[] = limb.contacts ?? [limb.bone];
            return {
              limb,
              contacts,
              identity: names.indexOf(supportIdentity(limb)),
              point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
                limb.localPoint,
              ),
              witnesses: (limb.floorPoints ?? []).map((witness) => ({
                bone: witness.bone,
                point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
                  witness.localPoint,
                ),
              })),
              shapes: body.profile.segments
                .filter((segment: IAutoMoviePhysicalSegment): boolean =>
                  contacts.includes(segment.bone),
                )
                .flatMap((segment: IAutoMoviePhysicalSegment) =>
                  segment.shapes.map((shape: IAutoMoviePhysicalShape) => ({
                    bone: segment.bone,
                    bounds:
                      AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowest(shape),
                  })),
                ),
              swing:
                AutoMovieEnginePhysics.preparePhysicalRecoveryLimbSwing(
                  limb.bone,
                ),
            };
          }),
        },
      ];
    }
    const alone: readonly IPhysicalContactSupportGoalsPattern[] =
      preparePattern(tracked);
    const balanced: readonly IPhysicalContactSupportGoalsPattern[] = [
      ...preparePattern(balance),
      ...alone,
    ];
    return (
      target: IAutoMoviePhysicalSimulationInput.ITarget,
      t: number,
      step: number,
      state?: IAutoMoviePhysicalRecoveryState,
    ): IAutoMoviePhysicalContactSupportRows.ISupport[] => {
    /*
     * Preserve original enabled endpoint promises and explicitly stationary support
     * patches. Recovery goals come from the declared trajectory, never an unmet
     * fitted pose; moving or reserved endpoints retain XYZ without a planted-plane
     * claim.
     */
      const result: IAutoMoviePhysicalContactSupportRows.ISupport[] = [];
      const identities: number[] = [];
      for (const { compute, balanced: own, limbs } of state
        ? balanced
        : alone) {
        const goals: Record<string, IAutoMovieVector3> = compute(
          target,
          state,
          t,
        );
        for (const {
        limb,
        contacts,
        identity,
        point: pointOf,
        witnesses,
        shapes,
        swing,
      } of limbs) {
          if (!own && (target.supportStrength?.[limb.bone] ?? 0) <= 0) continue;
          if (identities.includes(identity)) continue;
          identities.push(identity);
          const point: IAutoMovieVector3 = goals[limb.bone]!;
          const previous: IAutoMovieVector3 = pointOf(
            body.targets[Math.max(0, step - 1)]!.segments[limb.bone]!,
          );
          const authored: IAutoMovieVector3 = pointOf(
            target.segments[limb.bone]!,
          );
          const stationary: boolean =
          AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(authored, previous)) * rate <=
          64 * Number.EPSILON * Math.max(1, AutoMovieEngineVector3.length(authored) * rate);
          const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            point,
            authored,
          );
          const height: number = witnesses.length
          ? Math.max(
              ...witnesses.map((witness): number =>
                Math.abs(
                  witness.point(target.segments[witness.bone]!).y +
                    shift.y -
                    floor,
                ),
              ),
            )
          : Math.abs(
              Math.min(
                ...shapes.map(
                  ({ bone, bounds }): number =>
                    bounds(target.segments[bone]!) + shift.y,
                ),
              ) - floor,
            );
          result.push({
          bone: limb.bone,
          localPoint: limb.localPoint,
          point,
          ...(stationary &&
          height <= tolerance &&
          !target.unavailableSupports?.includes(limb.bone) &&
          swing(state) === undefined
            ? { patch: { contacts, floorPoints: limb.floorPoints, floor } }
            : {}),
        });
        }
      }
      return result;
    };
  }

  /**
   * Keep an endpoint's existing XYZ promise and its explicitly declared real
   * support plane in the same solve. Geometry, witnesses and original goals are
   * borrowed only for this invocation.
   */
  export function preparePhysicalContactSupportRows(
    input: Omit<IAutoMoviePhysicalContactSupportRows.IInput, "supports">,
  ): (
    supports: IAutoMoviePhysicalContactSupportRows.IInput["supports"],
  ) => IAutoMovieLinearizePhysicalTargetRows.IRows[] {
    const interval: ReturnType<typeof prepareLinearizePhysicalInterval> =
      prepareLinearizePhysicalInterval(input.floor);
    /*
     * Keep an endpoint's existing XYZ promise and its explicitly declared real
     * support plane in the same solve. Geometry, witnesses and original goals are
     * borrowed only for this invocation.
     */
    const profile: IAutoMoviePhysicalProfile = input.profile;

    const floors: IAutoMovieLinearizePhysicalTargetRows.IRows[] =
      profile.segments.flatMap(
        (
          segment: IAutoMoviePhysicalSegment,
        ): IAutoMovieLinearizePhysicalTargetRows.IRows[] =>
          segment.shapes.map(
            (
              shape: IAutoMoviePhysicalShape,
            ): IAutoMovieLinearizePhysicalTargetRows.IRows => {
              const lowest = preparePhysicalGeometryMinimumY(input.geometry, {
                body: input.body,
                bone: segment.bone,
                shape,
              });
              const minimum = (poses: Poses): number =>
                lowest(poses[segment.bone]!);
              return {
                bones: [segment.bone],
                measure: (poses: Poses): number[] => [
                  Math.min(0, minimum(poses) - input.floor),
                ],
                linearize: (poses: Poses): ((probe: Poses) => number[]) => {
                  const model: (value: number) => number[] = interval(
                    minimum(poses),
                  );
                  return (probe: Poses): number[] => model(minimum(probe));
                },
              };
            },
          ),
      );
    return (
      supports: IAutoMoviePhysicalContactSupportRows.IInput["supports"],
    ): IAutoMovieLinearizePhysicalTargetRows.IRows[] => [
      ...floors,
      ...supports.map(
        (
          support: IAutoMoviePhysicalContactSupportRows.ISupport,
        ): IAutoMovieLinearizePhysicalTargetRows.IRows => {
          const names: string[] = [support.bone];
          const patch: IAutoMoviePhysicalContactSupportRows.ISupport["patch"] =
            support.patch;
          if (
            !profile.segments.some(
              (segment: IAutoMoviePhysicalSegment): boolean =>
                segment.bone === support.bone,
            ) ||
            (patch !== undefined &&
              (!patch.contacts.length ||
                patch.contacts.some(
                  (bone: string, index: number): boolean =>
                    patch.contacts.indexOf(bone) !== index,
                ) ||
                patch.contacts.some(
                  (bone: string): boolean =>
                    !profile.segments.some(
                      (segment: IAutoMoviePhysicalSegment): boolean =>
                        segment.bone === bone && segment.shapes.length > 0,
                    ),
                ) ||
                (patch.floorPoints !== undefined &&
                  (patch.floorPoints.length > 64 ||
                    patch.floorPoints.some(
                      (point: {
                        bone: string;
                        localPoint: IAutoMovieVector3;
                      }): boolean => !patch.contacts.includes(point.bone),
                    )))))
          )
            throw new Error("Invalid physical contact support patch");
          for (const bone of patch?.contacts ?? [])
            if (!names.includes(bone)) names.push(bone);
          const carriers: IAutoMoviePhysicalSegment[] = profile.segments.filter(
            (segment: IAutoMoviePhysicalSegment): boolean =>
              patch?.contacts.includes(segment.bone) ?? false,
          );
          const bounds: readonly IPhysicalContactSupportGoalsShape[] =
            carriers.flatMap((segment: IAutoMoviePhysicalSegment) =>
              segment.shapes.map(
                (
                  shape: IAutoMoviePhysicalShape,
                ): IPhysicalContactSupportGoalsShape => ({
                  bone: segment.bone,
                  bounds:
                    AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowest(shape),
                }),
              ),
            );
          const pointOf: (
            pose: IAutoMovieRigidTransform,
          ) => IAutoMovieVector3 =
            AutoMovieEnginePhysics.preparePhysicalSupportPoint(
              support.localPoint,
            );
          const witnesses: readonly IPhysicalContactSupportGoalsWitness[] = (
            patch?.floorPoints ?? []
          ).map((point) => ({
            bone: point.bone,
            point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
              point.localPoint,
            ),
          }));
          const patchInterval:
            | ReturnType<typeof prepareLinearizePhysicalInterval>
            | undefined =
            patch !== undefined && witnesses.length
              ? prepareLinearizePhysicalInterval(patch.floor)
              : undefined;
          function minimum(poses: Poses): number {
            return Math.min(
              ...bounds.map(({ bone, bounds }): number =>
                bounds(poses[bone]!),
              ),
            );
          }
          function measure(poses: Poses, linearFloor?: (value: number) => number[]): number[] {
            const difference: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              pointOf(poses[support.bone]!),
              support.point,
            );
            if (!patch) return [difference.x, difference.y, difference.z];
            const lowest: number = minimum(poses);
            const clearance: number = lowest - patch.floor;
            return [
              difference.x,
              difference.y,
              difference.z,
              ...witnesses.map(
                ({ bone, point }): number => point(poses[bone]!).y - patch.floor,
              ),
              linearFloor === undefined
                ? witnesses.length ? Math.min(0, clearance) : clearance
                : linearFloor(lowest)[0]!,
            ];
          }
          return {
            bones: names,
            measure,
            linearize: (poses: Poses): ((probe: Poses) => number[]) => {
              const floor: ((value: number) => number[]) | undefined =
                patchInterval?.(minimum(poses));
              return (probe: Poses): number[] => measure(probe, floor);
            },
          };
        },
      ),
    ];
  }

  /**
   * The limbs a recovery swing has lifted: under way and no longer seated,
   * which the stance and support tracking no longer carry.
   *
   * @param state The recovery's state, if any.
   * @returns Their endpoint bones, the swing's first.
   */
  export function physicalRecoveryLifted(
    state: IAutoMoviePhysicalRecoveryState | undefined,
  ): string[] {
    /*
     * The limbs a recovery swing has lifted: under way and no longer seated, which
     * the stance and support tracking no longer carry.
     * Parameter state: The recovery's state, if any.
     * Returns: Their endpoint bones, the swing's first.
     */
    return AutoMovieEnginePhysics.physicalRecoverySwing(state)
      .map((step: IAutoMovieStepPlanner.IStep): string => step.bone)
      .filter((bone: string): boolean => !state?.seating?.[bone]);
  }

  /**
   * The step under way for a limb, if any.
   *
   * @param state The recovery's state, if any.
   * @param bone The limb's endpoint bone.
   * @returns Its step, or undefined.
   */
  export function preparePhysicalRecoveryLimbSwing(
    bone: string,
  ): (
    state: IAutoMoviePhysicalRecoveryState | undefined,
  ) => IAutoMovieStepPlanner.IStep | undefined {
    /*
     * The step under way for a limb, if any.
     * Parameter state: The recovery's state, if any.
     * Parameter bone: The limb's endpoint bone.
     * Returns: Its step, or undefined.
     */
    return (
      state: IAutoMoviePhysicalRecoveryState | undefined,
    ): IAutoMovieStepPlanner.IStep | undefined =>
      AutoMovieEnginePhysics.physicalRecoverySwing(state).find(
        (step: IAutoMovieStepPlanner.IStep): boolean => step.bone === bone,
      );
  }

  /**
   * The limbs asked to step that have not lifted: still support, each giving up
   * its share over its unloading ramp.
   *
   * @param state The recovery's state, if any.
   * @returns Their endpoint bones, the swing's first.
   */
  export function physicalRecoveryRequested(
    state: IAutoMoviePhysicalRecoveryState | undefined,
  ): string[] {
    /*
     * The limbs asked to step that have not lifted: still support, each giving up
     * its share over its unloading ramp.
     * Parameter state: The recovery's state, if any.
     * Returns: Their endpoint bones, the swing's first.
     */
    return AutoMovieEnginePhysics.physicalRecoverySwing(state)
      .map((step: IAutoMovieStepPlanner.IStep): string => step.bone)
      .filter((bone: string): boolean => !!state?.seating?.[bone]);
  }

  /**
   * Where a limb's step under way is recorded: its latest unresolved record.
   *
   * @param steps The recovery's recorded steps, in time order.
   * @param bone The limb's endpoint bone.
   * @returns The record's index, or -1 when the limb has none.
   */
  export function physicalRecoveryStepRecord(
    steps: IAutoMoviePhysicalRecoveryState["steps"],
    bone: string,
  ): number {
    /*
     * Where a limb's step under way is recorded: its latest unresolved record.
     * Parameter steps: The recovery's recorded steps, in time order.
     * Parameter bone: The limb's endpoint bone.
     * Returns: The record's index, or -1 when the limb has none.
     */
    for (let index: number = steps.length - 1; index >= 0; index--)
      if (steps[index]!.bone === bone && !steps[index]!.resolved) return index;
    return -1;
  }

  /**
   * The steps a recovery has under way (`advancePhysicalBalance`), any limbs at
   * once. Each lifts as its step begins.
   *
   * @param state The recovery's state, if any.
   * @returns The swing, then the swings in the order they lifted; empty with
   *   none.
   */
  export function physicalRecoverySwing(
    state: IAutoMoviePhysicalRecoveryState | undefined,
  ): IAutoMovieStepPlanner.IStep[] {
    /*
     * The steps a recovery has under way (`advancePhysicalBalance`), any limbs at
     * once. Each lifts as its step begins.
     * Parameter state: The recovery's state, if any.
     * Returns: The swing, then the swings in the order they lifted; empty with
     * none.
     */
    return [
      ...(state?.swing ? [state.swing] : []),
      ...Object.values(state?.swings ?? {}),
    ];
  }

  /**
   * Compute the unchanged reach-sphere root-lowering request without running
   * endpoint IK whose poses would be discarded. This is a bounded motor intent,
   * never a correction to an actual root.
   */
  export function preparePhysicalSupportRootDrop(
    fixed: Pick<
      IAutoMoviePhysicalSupportRootDrop.IInput,
      "profile" | "pattern"
    >,
  ): (
    input: Omit<
      IAutoMoviePhysicalSupportRootDrop.IInput,
      "profile" | "pattern"
    >,
  ) => number {
    const limbs: readonly IPhysicalSupportRootDropLimb[] =
      fixed.pattern.limbs.map((limb): IPhysicalSupportRootDropLimb => ({
        bone: limb.bone,
        endpoint: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
          limb.localPoint,
        ),
        reached: limb.reach !== undefined,
        path: (limb.reach
          ? [limb.reach.root, limb.reach.middle, limb.reach.tip]
          : limb.chain
        ).map((bone: string) =>
          AutoMovieEnginePhysics.preparePhysicalJointPoint(fixed.profile, bone),
        ),
      }));
    return (
      input: Omit<
        IAutoMoviePhysicalSupportRootDrop.IInput,
        "profile" | "pattern"
      >,
    ): number => {
    /*
     * Compute the unchanged reach-sphere root-lowering request without running
     * endpoint IK whose poses would be discarded. This is a bounded motor intent,
     * never a correction to an actual root.
     */
      let rootDrop: number = 0;
      for (const limb of limbs) {
        const endpoint: IAutoMovieVector3 = limb.endpoint(
          input.targets[limb.bone]!,
        );
        let goal: IAutoMovieVector3 = input.goals[limb.bone] ?? endpoint;
        const path: readonly IAutoMovieVector3[] = limb.path.map((point) =>
          point(input.targets),
        );
        if (limb.reached)
        goal = AutoMovieEngineVector3.subtract(
          goal,
          AutoMovieEngineVector3.subtract(endpoint, path.at(-1)!),
        );
        const proximal: IAutoMovieVector3 = path[0]!;
        let length: number = 0;
        for (let i: number = 1; i < path.length; i++)
        length += AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(path[i]!, path[i - 1]!),
        );
        if (!limb.reached)
        length += AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(endpoint, path.at(-1)!),
        );
        const horizontal: number = Math.hypot(
          goal.x - proximal.x,
          goal.z - proximal.z,
        );
        if (horizontal < length)
        rootDrop = Math.max(
          rootDrop,
          proximal.y -
            goal.y -
            Math.sqrt(length * length - horizontal * horizontal),
        );
      }
      return Math.min(input.maximumRootDrop, Math.max(0, rootDrop));
    };
  }

  /**
   * Fit one body's contact, support, floor and avoidance goals at its actual
   * root. An external receiver stays at the simultaneous actual placement.
   */
  export function preparePlanPhysicalContactTargets(
    fixed: IPlanPhysicalContactTargetsFixed,
  ): (
    input: Omit<
      IAutoMoviePlanPhysicalContactTargets.IInput,
      keyof IPlanPhysicalContactTargetsFixed
    >,
  ) => IAutoMoviePlanPhysicalContactTargets.IResult {
    const profile: IAutoMoviePhysicalProfile = fixed.profiles[fixed.body]!;
    const bonesOf = preparePhysicalContactTargetBones(
      profile,
      fixed.selfAvoidance,
    );
    const seed = prepareInitialPhysicalContactTargets(profile, fixed.body);
    const rowsOf = preparePhysicalContactTargetRows(fixed);
    return (
      moment: Omit<
        IAutoMoviePlanPhysicalContactTargets.IInput,
        keyof IPlanPhysicalContactTargetsFixed
      >,
    ): IAutoMoviePlanPhysicalContactTargets.IResult => {
    /*
     * Fit one body's contact, support, floor and avoidance goals at its actual
     * root. An external receiver stays at the simultaneous actual placement.
     */
      const prepared: ReturnType<typeof rowsOf> =
      rowsOf(moment, () => seed(moment));
      const bones: readonly string[] = bonesOf(moment);
      if (!bones.length) return { targets: prepared.initial, residuals: {} };
      const result: IAutoMovieSolvePhysicalArticulationTargets.IResult =
      AutoMovieEnginePhysics.prepareSolvePhysicalArticulationTargets({ profile, bones })(
        {
          targets: prepared.initial,
          iterations: prepared.iterations,
          tolerance: prepared.tolerance,
          measure: (poses: IAutoMoviePoses): number[] =>
            prepared.rows.flatMap(
              (row: IAutoMovieLinearizePhysicalTargetRows.IRows): number[] =>
                row.measure(poses),
            ),
          linearize: AutoMovieEnginePhysics.prepareLinearizePhysicalTargetRows(
            prepared.rows,
          ),
        },
      );
      return {
        targets: result.targets,
        residuals: Object.fromEntries(
          [...prepared.bindings, ...prepared.points].map(
            (entry: (typeof prepared.bindings)[number]): [string, number] => [
              entry.id,
              Math.hypot(...entry.rows.measure(result.targets)),
            ],
          ),
        ),
      };
    };
  }

  /** What no moment of a body's contact targets changes. */
  export type IPlanPhysicalContactTargetsFixed = Pick<
    IAutoMoviePlanPhysicalContactTargets.IInput,
    "body" | "profiles" | "selfAvoidance" | "geometry" | "floor"
  >;

  /**
   * Fit declared support patches to a plane using their actual convex geometry.
   * Keep authored endpoint goals and their floor constraints in the same fit,
   * retaining any unresolved residual. A shared root-drop budget is consumed
   * across passes; cached bodies are never corrected. Non-planted patches
   * preserve their authored clearance, clamped to the floor, so a root-drop
   * correction cannot drive a swinging sole below it.
   */
  export function preparePlanPhysicalFloorSupportTargets(
    fixed: Omit<
      IAutoMoviePlanPhysicalFloorSupportTargets.IInput,
      "targets" | "goals" | "planted" | "endpointHeights"
    >,
  ): (
    input: Pick<
      IAutoMoviePlanPhysicalFloorSupportTargets.IInput,
      "targets" | "goals" | "planted" | "endpointHeights"
    >,
  ) => IAutoMoviePlanPhysicalFloorSupportTargets.IResult {
    const refused: boolean =
      fixed.passes < 1 || fixed.passes > 16 || fixed.maximumRootDrop < 0;
    const limbs: readonly IPlanPhysicalFloorSupportTargetsLimb[] =
      fixed.pattern.limbs.map((limb): IPlanPhysicalFloorSupportTargetsLimb => ({
        limb,
        point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
          limb.localPoint,
        ),
        patch: (limb.contacts ?? [limb.bone]).map((bone: string) => ({
          bone,
          bounds: fixed.profile.segments
            .find(
              (candidate: IAutoMoviePhysicalSegment): boolean =>
                candidate.bone === bone,
            )
            ?.shapes.map((shape: IAutoMoviePhysicalShape) =>
              AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowest(shape),
            ),
        })),
      }));
    const plan: ReturnType<
      typeof AutoMovieEnginePhysics.preparePlanPhysicalSupportTargets
    > = AutoMovieEnginePhysics.preparePlanPhysicalSupportTargets(fixed);
    function minimum(
      { limb, patch }: IPlanPhysicalFloorSupportTargetsLimb,
      targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
    ): number {
      let lowest: number = Infinity;
      let hasShape: boolean = false;
      for (const { bone, bounds } of patch) {
        const pose: IAutoMovieRigidTransform | undefined = targets[bone];
        if (!bounds || !pose) throw new Error(`Missing support patch ${bone}`);
        for (const read of bounds) {
          hasShape = true;
          lowest = Math.min(lowest, read(pose));
        }
      }
      if (!hasShape) throw new Error(`Empty support patch ${limb.bone}`);
      return lowest;
    }
    const fits = limbs.map((entry) => {
      function prepare(planted: boolean): ReturnType<typeof preparePhysicalFloorChainFit> {
        const { limb } = entry;
        try {
          return preparePhysicalFloorChainFit({
            profile: fixed.profile,
            chain: limb.chain,
            contacts: limb.contacts ?? [limb.bone],
            localPoint: limb.localPoint,
            floorPoints: planted ? limb.floorPoints : undefined,
            fitPatchMinimum: planted,
            iterations: fixed.iterations,
            tolerance: fixed.tolerance,
          }, (targets) => minimum(entry, targets));
        } catch (error) {
          const refuse = (): never => { throw error; };
          return { solve: refuse, residual: refuse };
        }
      }
      return { planted: prepare(true), flying: prepare(false) };
    });
    return (
      input: Pick<
        IAutoMoviePlanPhysicalFloorSupportTargets.IInput,
        "targets" | "goals" | "planted" | "endpointHeights"
      >,
    ): IAutoMoviePlanPhysicalFloorSupportTargets.IResult => {
    /*
     * Fit declared support patches to a plane using their actual convex geometry.
     * Keep authored endpoint goals and their floor constraints in the same fit,
     * retaining any unresolved residual. A shared root-drop budget is consumed
     * across passes; cached bodies are never corrected. Non-planted patches
     * preserve their authored clearance, clamped to the floor, so a root-drop
     * correction cannot drive a swinging sole below it.
     */
      if (
      refused ||
      Object.keys(input.endpointHeights ?? {}).some(
        (bone: string): boolean =>
          !limbs.some(({ limb }): boolean => limb.bone === bone),
      ) ||
      input.planted.some(
        (bone: string): boolean =>
          !limbs.some(({ limb }): boolean => limb.bone === bone),
      )
    )
      throw new Error("Invalid floor-support fitting policy");
    // Owned copies of each pose's two vectors, the generic serializer's result
    // without its cost.
      let targets: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
      Object.entries(input.targets).map(
        ([bone, pose]: [string, IAutoMovieRigidTransform]): [
          string,
          IAutoMovieRigidTransform,
        ] => [
          bone,
          { position: { ...pose.position }, rotation: { ...pose.rotation } },
        ],
      ),
    );
      const goals: Record<string, IAutoMovieVector3> = Object.fromEntries(
        limbs.map(({ limb, point }): [string, IAutoMovieVector3] => [
          limb.bone,
          { ...(input.goals[limb.bone] ?? point(targets[limb.bone]!)) },
        ]),
      );
      const stances: readonly IPlanPhysicalFloorSupportTargetsStance[] =
      limbs.map((entry, index): IPlanPhysicalFloorSupportTargetsStance => {
        const planted: boolean = input.planted.includes(entry.limb.bone);
        return {
          entry,
          fit: planted ? fits[index]!.planted : fits[index]!.flying,
          height: input.endpointHeights?.[entry.limb.bone],
          plane: planted
            ? fixed.floor
            : Math.max(
                fixed.floor,
                minimum(entry, targets) +
                  goals[entry.limb.bone]!.y -
                  entry.point(targets[entry.limb.bone]!).y,
              ),
        };
      });
      let rootDrop: number = 0;
      const residuals: Record<string, number> = Object.create(null);
      const floorErrors: Record<string, number> = Object.create(null);
      for (let pass: number = 0; pass < fixed.passes; pass++) {
        for (const { entry, height, plane } of stances)
        goals[entry.limb.bone]!.y =
          height ??
          entry.point(targets[entry.limb.bone]!).y +
            plane -
            minimum(entry, targets);
        const result: IAutoMoviePlanPhysicalSupportTargets.IResult = plan({
          targets,
          goals,
          maximumRootDrop: Math.max(0, fixed.maximumRootDrop - rootDrop),
        });
        targets = result.targets;
        rootDrop += result.rootDrop;
        for (const { entry, height, plane, fit } of stances) {
          const { limb } = entry;
          targets = fit.solve({
          targets,
          goal: goals[limb.bone]!,
          endpointHeight: height,
          floor: plane,
        }).targets;
        }
      // Later fits may move an earlier limb through a shared joint.
        let settled: boolean = true;
        for (const { entry, height, plane, fit } of stances) {
          const bone: string = entry.limb.bone;
          const error: number = minimum(entry, targets) - plane;
          goals[bone]!.y = height ?? entry.point(targets[bone]!).y - error;
          const residual: number = fit.residual(
            {
              targets,
              goal: goals[bone]!,
              endpointHeight: height,
              floor: plane,
            },
            error,
          );
          residuals[bone] = residual;
          floorErrors[bone] = error;
          if (
          !(
            residual <= fixed.tolerance &&
            Math.abs(error) <= fixed.tolerance
          )
        )
          settled = false;
        }
        if (settled) break;
      }
      return { targets, goals, residuals, floorErrors, rootDrop };
    };
  }

  /**
   * Correct support joint goals for the root's actual placement, so root
   * tracking error does not become foot sliding.
   */
  export function preparePlanPhysicalRootSupportTargets(
    body: IAutoMoviePlanPhysicalRootSupportTargets.IInput["body"],
    root: string,
  ): (
    input: Pick<
      IAutoMoviePlanPhysicalRootSupportTargets.IInput,
      "targets" | "excluded"
    >,
    pose: IAutoMovieRigidTransform,
  ) => Record<string, IAutoMovieRigidTransform> {
    /*
     * Correct support joint goals for the root's actual placement, so root tracking
     * error does not become foot sliding.
     */
    const policy: NonNullable<
      IAutoMoviePhysicalSimulationInput.IBody["supportTracking"]
    > = body.supportTracking!;
    const chained: typeof policy.pattern.limbs = policy.pattern.limbs.filter(
      (limb: (typeof policy.pattern.limbs)[number]): boolean =>
        limb.chain.length >= 2,
    );
    const points: readonly ((
      pose: IAutoMovieRigidTransform,
    ) => IAutoMovieVector3)[] = chained.map((limb) =>
      AutoMovieEnginePhysics.preparePhysicalSupportPoint(limb.localPoint),
    );
    const iterations: number = policy.iterations ?? 24;
    const tolerance: number = policy.tolerance ?? 0.001;
    const rebase: ReturnType<
      typeof AutoMovieEnginePhysics.prepareRebasePhysicalTargets
    > = AutoMovieEnginePhysics.prepareRebasePhysicalTargets(root);
    function preparePlan(
      limbs: typeof policy.pattern.limbs,
    ): ReturnType<
      typeof AutoMovieEnginePhysics.preparePlanPhysicalSupportTargets
    > {
      return AutoMovieEnginePhysics.preparePlanPhysicalSupportTargets({
        profile: body.profile,
        pattern: { ...policy.pattern, limbs },
        iterations,
        tolerance,
      });
    }
    const whole: ReturnType<typeof preparePlan> = preparePlan(chained);
    return (
      input: Pick<
        IAutoMoviePlanPhysicalRootSupportTargets.IInput,
        "targets" | "excluded"
      >,
      pose: IAutoMovieRigidTransform,
    ): Record<string, IAutoMovieRigidTransform> => {
      const kept: readonly number[] = chained.flatMap((limb, index): number[] =>
        limb.chain.some(
          (bone: string): boolean => input.excluded?.includes(bone) ?? false,
        )
          ? []
          : [index],
      );
      if (!kept.length || iterations === 0) return input.targets;
      const goals: Record<string, IAutoMovieVector3> = Object.fromEntries(
        kept.map((index): [string, IAutoMovieVector3] => {
          const { bone } = chained[index]!;
          return [bone, points[index]!(input.targets[bone]!)];
        }),
      );
      const plan: ReturnType<typeof preparePlan> =
        kept.length === chained.length
          ? whole
          : preparePlan(kept.map((index) => chained[index]!));
      return plan({
        targets: rebase(input.targets, pose),
        goals,
        maximumRootDrop: 0,
      }).targets;
    };
  }

  /**
   * Feed a changed support placement back to bounded joint goals. Root lowering
   * follows the actual chain reach sphere and an explicit posture budget; it
   * never teleports a body or moves the requested support to hide a residual.
   */
  export function preparePlanPhysicalSupportTargets(
    fixed: Pick<
      IAutoMoviePlanPhysicalSupportTargets.IInput,
      "profile" | "pattern" | "iterations" | "tolerance"
    >,
  ): (
    input: Pick<
      IAutoMoviePlanPhysicalSupportTargets.IInput,
      "targets" | "goals" | "maximumRootDrop"
    >,
  ) => IAutoMoviePlanPhysicalSupportTargets.IResult {
    const drop: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalSupportRootDrop
    > = AutoMovieEnginePhysics.preparePhysicalSupportRootDrop(fixed);
    const limbs: readonly IPlanPhysicalSupportTargetsLimb[] =
      fixed.pattern.limbs.map(
        (limb): IPlanPhysicalSupportTargetsLimb => ({
          bone: limb.bone,
          endpoint: limb.chain.at(-1)!,
          point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
            limb.localPoint,
          ),
          solve: AutoMovieEnginePhysics.prepareSolvePhysicalChainTarget({
            profile: fixed.profile,
            chain: limb.chain,
            localPoint: limb.localPoint,
            iterations: fixed.iterations,
            tolerance: fixed.tolerance,
          }),
        }),
      );
    return (
      input: Pick<
        IAutoMoviePlanPhysicalSupportTargets.IInput,
        "targets" | "goals" | "maximumRootDrop"
      >,
    ): IAutoMoviePlanPhysicalSupportTargets.IResult => {
    /*
     * Feed a changed support placement back to bounded joint goals. Root lowering
     * follows the actual chain reach sphere and an explicit posture budget; it
     * never teleports a body or moves the requested support to hide a residual.
     */
      const rootDrop: number = drop(input);
      let targets: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
      Object.entries(input.targets).map(
        ([bone, pose]: [string, IAutoMovieRigidTransform]): [
          string,
          IAutoMovieRigidTransform,
        ] => [
          bone,
          {
            position: { ...pose.position, y: pose.position.y - rootDrop },
            rotation: { ...pose.rotation },
          },
        ],
      ),
    );
      const residuals: Record<string, number> = Object.create(null);
      const observations = limbs.map((limb) => {
      const goal = input.goals[limb.bone] ?? limb.point(input.targets[limb.bone]!);
      const result = limb.solve({ targets, goal });
      targets = result.targets;
      return {
        limb,
        goal,
        pose: targets[limb.endpoint],
        residual: result.residual,
      };
    });
      for (const { limb, goal, pose, residual } of observations) {
        const final = targets[limb.endpoint];
        residuals[limb.bone] = final === pose
        ? residual
        : AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(limb.point(final!), goal),
          );
      }
      return { targets, rootDrop, residuals };
    };
  }

  /**
   * Build the world's collider-pair filter for one bound run: two colliders of
   * the same segment, of a joint's two segments, or of a pair the profile
   * declares in `collisionExclusions` never touch; colliders of different scene
   * bodies, and a body's undeclared non-adjacent segments, always may. The
   * world consults the filter for contact response and for sensor overlaps
   * alike, so the compliant layer sees the same pairs as the rigid solve. Every
   * collider of a segment shares its record, including a compliant surface's
   * rigid core. A collider the binding does not identify is resolved by
   * `isPhysicalPairExcluded` on the live input, which the floor and unknown
   * colliders pass.
   *
   * @param input The admitted simulation input: profiles, joints and
   *   exclusions.
   * @param bound The world's binding: collider identities by handle.
   * @returns The filter `AutoMovieEngineXpbdWorld.step` takes; true admits the
   *   pair.
   */
  export function preparePhysicalContactHooks(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    bound: IAutoMovieEnginePhysicalBinding,
  ): AutoMovieEngineXpbdWorld.Filter {
    /*
     * Build the world's collider-pair filter for one bound run: two colliders of
     * the same segment, of a joint's two segments, or of a pair the profile
     * declares in `collisionExclusions` never touch; colliders of different scene
     * bodies, and a body's undeclared non-adjacent segments, always may. The world
     * consults the filter for contact response and for sensor overlaps alike, so
     * the compliant layer sees the same pairs as the rigid solve. Every collider of
     * a segment shares its record, including a compliant surface's rigid core. A
     * collider the binding does not identify is resolved by
     * `isPhysicalPairExcluded` on the live input, which the floor and unknown
     * colliders pass.
     * Parameter input: The admitted simulation input: profiles, joints and exclusions.
     * Parameter bound: The world's binding: collider identities by handle.
     * Returns: The filter `AutoMovieEngineXpbdWorld.step` takes; true admits the pair.
     */
    // By body, then by two of its segments: whether they never touch.
    const apart: boolean[][][] = input.bodies.map(
      ({ profile }, body): boolean[][] => {
        const bones: readonly string[] = bound.bones[body]!;
        const links: readonly [number, number][] = [
          ...profile.joints.map((joint): [number, number] => [
            bones.indexOf(joint.parent),
            bones.indexOf(joint.child),
          ]),
          ...(profile.collisionExclusions ?? []).map(
            (pair): [number, number] => [
              bones.indexOf(pair.a),
              bones.indexOf(pair.b),
            ],
          ),
        ];
        const apart: boolean[][] = profile.segments.map(() => profile.segments.map(() => false));
        for (const [first, second] of links) {
          const a = apart[first];
          const b = apart[second];
          if (a === undefined || b === undefined) continue;
          a[second] = true;
          b[first] = true;
        }
        return apart;
      },
    );
    const pairExcluded: (first: number, second: number) => boolean =
      AutoMovieEnginePhysics.prepareIsPhysicalPairExcluded(input, bound);

    // The body and segment of each collider, by its handle.
    const owners: (ISegment | undefined)[] = bound.colliders.map(
      (identity: IAutoMovieContactReceipt["a"]): ISegment | undefined => {
        const body: number = bound.ids.indexOf(identity.body);
        const segment: number =
          bound.bones[body]?.indexOf(identity.bone) ?? -1;
        return segment < 0 ? undefined : { body, segment };
      },
    );

    return (
      first: AutoMovieEngineXpbdCollider,
      second: AutoMovieEngineXpbdCollider,
    ): boolean => !excluded(first.handle, second.handle);

    /*
     * Resolve the same-owner pairs once, keeping the profile lookup for unmapped
     * handles.
     */
    function excluded(first: number, second: number): boolean {
      const left: ISegment | undefined = owners[first];
      const right: ISegment | undefined = owners[second];
      if (left === undefined || right === undefined)
        return pairExcluded(first, second);
      if (left.body !== right.body) return false;
      if (left.segment === right.segment) return true;
      return apart[left.body]![left.segment]![right.segment]!;
    }
  }

  /**
   * Bounded cyclic projection of a common root translation onto support-reach
   * balls. Each limb origin translates equally; support goals remain fixed.
   * This produces a kinematic seed, never teleports a simulated body. Convex
   * projection can exhaust its finite budget or meet incompatible balls; the
   * original residual remains observable and no goal is moved to hide it.
   */
  export function projectPhysicalSupportReach(
    input: IAutoMovieProjectPhysicalSupportReach.IInput,
  ): IAutoMovieProjectPhysicalSupportReach.IResult {
    /*
     * Bounded cyclic projection of a common root translation onto support-reach
     * balls. Each limb origin translates equally; support goals remain fixed. This
     * produces a kinematic seed, never teleports a simulated body. Convex
     * projection can exhaust its finite budget or meet incompatible balls; the
     * original residual remains observable and no goal is moved to hide it.
     */
    if (
      input.maximumTranslation < 0 ||
      input.iterations < 1 ||
      input.iterations > 64 ||
      input.tolerance < 0 ||
      input.supports.some(
        (support: (typeof input.supports)[number]): boolean =>
          support.radius <= 0,
      )
    )
      throw new Error("Invalid bounded support-reach projection");
    let translation: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (let iteration: number = 0; iteration < input.iterations; iteration++) {
      for (const support of input.supports) {
        const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          support.target,
          AutoMovieEngineVector3.add(support.origin, translation),
        );
        const distance: number = AutoMovieEngineVector3.length(delta);
        if (distance > support.radius)
          translation = AutoMovieEngineVector3.add(
            translation,
            AutoMovieEngineVector3.scale(delta, (distance - support.radius) / distance),
          );
        const length: number = AutoMovieEngineVector3.length(translation);
        if (length > input.maximumTranslation)
          translation = AutoMovieEngineVector3.scale(
            translation,
            input.maximumTranslation / length,
          );
      }
      if (excess(translation) <= input.tolerance) break;
    }
    const maximumExcess: number = excess(translation);
    return {
      translation,
      maximumExcess,
      converged: maximumExcess <= input.tolerance,
    };

    /*
     * Re-evaluate every original ball after the entire sweep.
     */
    function excess(translation: IAutoMovieVector3): number {
      return Math.max(
        0,
        ...input.supports.map(
          (support: (typeof input.supports)[number]): number =>
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(
                support.target,
                AutoMovieEngineVector3.add(support.origin, translation),
              ),
            ) - support.radius,
        ),
      );
    }
  }

  /**
   * A step's touching pairs that responded, one manifold each: non-sensor pairs
   * with their normal from the first collider toward the second and every patch
   * point's world witness midpoint, its separation where the step found it and
   * the normal impulse the step transferred there: the position passes'
   * multiplier over the substep, `lambda / h`, plus the velocity passes'
   * impulse, which together are the momentum the contact gave each body.
   *
   * @param contacts The step's contacts, the points of one pair adjacent.
   * @param h The substep, seconds.
   * @returns Fresh manifolds, in pair order; their colliders are the contacts'.
   */
  export function readXpbdManifolds(
    contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
    h: number,
  ): AutoMovieEngineXpbdWorld.IManifold[] {
    /*
     * A step's touching pairs that responded, one manifold each: non-sensor pairs
     * with their normal from the first collider toward the second and every patch
     * point's world witness midpoint, its separation where the step found it and
     * the normal impulse the step transferred there: the position passes'
     * multiplier over the substep, `lambda / h`, plus the velocity passes' impulse,
     * which together are the momentum the contact gave each body.
     * Parameter contacts: The step's contacts, the points of one pair adjacent.
     * Parameter h: The substep, seconds.
     * Returns: Fresh manifolds, in pair order; their colliders are the contacts'.
     */
    const result: AutoMovieEngineXpbdWorld.IManifold[] = [];
    for (const contact of contacts) {
      if (contact.a.sensor || contact.b.sensor) continue;
      let manifold: AutoMovieEngineXpbdWorld.IManifold | undefined =
        result[result.length - 1];
      if (manifold === undefined || manifold.pair !== contact.pair) {
        manifold = {
          pair: contact.pair,
          a: contact.a,
          b: contact.b,
          normal: { ...contact.normal },
          friction: contact.friction,
          points: [],
        };
        result.push(manifold);
      }
      manifold.points.push({
        point: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.add(
              contact.a.body.center,
              AutoMovieEngineQuaternion.rotateVector(
                contact.a.body.orientation,
                contact.localA,
              ),
            ),
            AutoMovieEngineVector3.add(
              contact.b.body.center,
              AutoMovieEngineQuaternion.rotateVector(
                contact.b.body.orientation,
                contact.localB,
              ),
            ),
          ),
          0.5,
        ),
        separation: contact.detected,
        impulse: contact.normalLambda / h + contact.velocityImpulse,
      });
    }
    return result;
  }

  /** Merge core and compliant-surface impulses into one shape-pair episode. */
  export function recordPhysicalContact(
    input: IAutoMovieRecordPhysicalContact.IInput,
  ): IAutoMovieContactReceipt {
    return recordContact(
      input.a,
      input.b,
      JSON.stringify(input.a),
      JSON.stringify(input.b),
      input,
    );
  }

  /** Prepare one solver's bound collider identities for contact contributions. */
  export function prepareRecordPhysicalContact(
    colliders: readonly (IAutoMovieContactReceipt["a"] | undefined)[],
  ): (
    a: number,
    b: number,
    input: Omit<IAutoMovieRecordPhysicalContact.IInput, "a" | "b">,
  ) => IAutoMovieContactReceipt {
    const sides = colliders.map((side) =>
      side === undefined ? undefined : { side, key: JSON.stringify(side) },
    );
    function sideAt(handle: number) {
      const fixed = sides[handle];
      if (fixed !== undefined) return fixed;
      const added: IAutoMovieContactReceipt["a"] = colliders[handle]!;
      return { side: added, key: JSON.stringify(added) };
    }
    return (a, b, input) => {
      const left = sideAt(a);
      const right = sideAt(b);
      return recordContact(left.side, right.side, left.key, right.key, input);
    };
  }

  /**
   * Resolve a collision between bodies `a` and `b` across unit contact `normal`
   * (pointing from `a` to `b`) into an abstracted {@link IAutoMovieImpact}.
   *
   * Impulse is the textbook normal response, `jn = (1+e)·closing / (1/mₐ +
   * 1/m_b)`, but the **effective restitution and a qualitative kind** come from
   * a cheap, deterministic material heuristic rather than a contact solver: a
   * fast strike into a soft, penetrable body **embeds** (no rebound) or, if
   * very fast and very soft, passes **through** (only a fraction of the
   * momentum transfers); a hard, bouncy pair **bounces**; otherwise it
   * **deflects**. Bodies already separating yield a pure `deflect` with no
   * impulse.
   */
  export function resolveImpact(
    a: IAutoMovieImpactBodyState,
    b: IAutoMovieImpactBodyState,
    normal: IAutoMovieVector3,
  ): IAutoMovieImpact {
    /*
     * Resolve a collision between bodies `a` and `b` across unit contact `normal`
     * (pointing from `a` to `b`) into an abstracted IAutoMovieImpact.
     *
     * Impulse is the textbook normal response, `jn = (1+e)·closing / (1/mₐ +
     * 1/m_b)`, but the **effective restitution and a qualitative kind** come from a
     * cheap, deterministic material heuristic rather than a contact solver: a fast
     * strike into a soft, penetrable body **embeds** (no rebound) or, if very fast
     * and very soft, passes **through** (only a fraction of the momentum
     * transfers); a hard, bouncy pair **bounces**; otherwise it **deflects**.
     * Bodies already separating yield a pure `deflect` with no impulse.
     */
    assertImpactBody("a", a);
    assertImpactBody("b", b);

    const normalLengthSq: number = AutoMovieEngineVector3.dot(normal, normal);
    if (normalLengthSq === 0)
      throw new RangeError("impact normal must be non-zero");

    const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(normal);
    const vRel: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      b.velocity,
      a.velocity,
    ); // b relative to a
    const vRelN: number = AutoMovieEngineVector3.dot(vRel, n);
    const closing: number = -vRelN; // > 0 when approaching

    if (closing <= 0)
      return {
        normal: n,
        speed: 0,
        impulse: AutoMovieEngineVector3.create(0, 0, 0),
        velocityA: a.velocity,
        velocityB: b.velocity,
        kind: "deflect",
      };

    const e: number = a.restitution * b.restitution;
    let kind: AutoMovieImpactKind;
    if (b.penetrability >= 0.6 && closing >= EMBED_SPEED)
      kind =
        b.penetrability >= 0.85 && closing >= THROUGH_SPEED ? "through" : "embed";
    else if (e >= 0.5 && b.hardness >= 0.5) kind = "bounce";
    else kind = "deflect";

    // effective restitution + how much of the impulse actually lands
    const eEff: number = kind === "bounce" ? e : 0;
    const transfer: number = kind === "through" ? THROUGH_TRANSFER : 1;

    const invSum: number = 1 / a.mass + 1 / b.mass;
    const jn: number = (transfer * (1 + eEff) * closing) / invSum;
    const impulse: IAutoMovieVector3 = AutoMovieEngineVector3.scale(n, jn);

    return {
      normal: n,
      speed: closing,
      impulse,
      velocityA: AutoMovieEngineVector3.subtract(
        a.velocity,
        AutoMovieEngineVector3.scale(n, jn / a.mass),
      ),
      velocityB: AutoMovieEngineVector3.add(
        b.velocity,
        AutoMovieEngineVector3.scale(n, jn / b.mass),
      ),
      kind,
    };
  }

  /**
   * The recorded steps with a limb's step under way resolved: its latest
   * unresolved record marked with when and how it ended, for replay, audio and
   * support audits.
   *
   * @param steps The recovery's recorded steps, in time order.
   * @param bone The limb's endpoint bone.
   * @param resolved When the step was resolved, local seconds, and how.
   * @returns A new list, or the input itself when the limb has no record.
   */
  export function resolvePhysicalRecoveryStep(
    steps: IAutoMoviePhysicalRecoveryState["steps"],
    bone: string,
    resolved: NonNullable<
      IAutoMoviePhysicalRecoveryState["steps"][number]["resolved"]
    >,
  ): IAutoMoviePhysicalRecoveryState["steps"] {
    /*
     * The recorded steps with a limb's step under way resolved: its latest
     * unresolved record marked with when and how it ended, for replay, audio and
     * support audits.
     * Parameter steps: The recovery's recorded steps, in time order.
     * Parameter bone: The limb's endpoint bone.
     * Parameter resolved: When the step was resolved, local seconds, and how.
     * Returns: A new list, or the input itself when the limb has no record.
     */
    const at: number = AutoMovieEnginePhysics.physicalRecoveryStepRecord(
      steps,
      bone,
    );
    return at < 0
      ? steps
      : steps.map(
          (
            step: IAutoMoviePhysicalRecoveryState["steps"][number],
            index: number,
          ): IAutoMoviePhysicalRecoveryState["steps"][number] =>
            index === at ? { ...step, resolved } : step,
        );
  }

  /**
   * Return a warm support seed's redundant coordinates to the authored posture.
   *
   * A warm seed keeps the previous fit's task-space choice, such as which way a
   * near-straight chain bends. The support task constrains only each endpoint
   * and its planted floor witnesses, so a coordinate change in that task's null
   * space (a limb swivel or patch yaw) has no restoring term in the
   * least-squares fit, whose steps never leave the row space. Carried forward
   * from step to step, such a change accumulates under root sway. This applies
   * Liégeois's redundancy resolution once to the seed: the coordinate
   * difference to the admitted authored posture is split along the right
   * singular directions of the support-task Jacobian. Directions are returned
   * to authored from the smallest linearized task effect upward while the
   * root-sum-square of those effects stays within the fit's own residual
   * tolerance; the remaining directions keep the warm task-space choice. The
   * null space therefore always returns, and a near-singular row (whose
   * singular value is small but whose task effect is second order) does not
   * hold a first-order posture offset. The subsequent bounded fit corrects the
   * task within the same tolerance.
   *
   * Coordinates are the native independent twist coordinates θ = 2 atan(q_axis
   * / w) owned by {@link projectPhysicalJointRotation}. The Jacobian uses
   * central differences with the error-optimal step ε^(1/3); its truncation and
   * rounding noise is of relative order ε^(2/3), far below the tolerance
   * budget, so numerically null directions always return. ROM projection
   * follows the update.
   */
  export function prepareResolvePhysicalSupportRedundancy(
    fixed: Omit<
      IAutoMovieResolvePhysicalSupportRedundancy.IInput,
      "seed" | "authored"
    >,
  ): (
    input: Pick<
      IAutoMovieResolvePhysicalSupportRedundancy.IInput,
      "seed" | "authored"
    >,
  ) => Record<string, IAutoMovieRigidTransform> {
    /*
     * Return a warm support seed's redundant coordinates to the authored posture.
     *
     * A warm seed keeps the previous fit's task-space choice, such as which way a
     * near-straight chain bends. The support task constrains only each endpoint and
     * its planted floor witnesses, so a coordinate change in that task's null space
     * (a limb swivel or patch yaw) has no restoring term in the least-squares fit,
     * whose steps never leave the row space. Carried forward from step to step,
     * such a change accumulates under root sway. This applies Liégeois's redundancy
     * resolution once to the seed: the coordinate difference to the admitted
     * authored posture is split along the right singular directions of the
     * support-task Jacobian. Directions are returned to authored from the smallest
     * linearized task effect upward while the root-sum-square of those effects
     * stays within the fit's own residual tolerance; the remaining directions keep
     * the warm task-space choice. The null space therefore always returns, and a
     * near-singular row (whose singular value is small but whose task effect is
     * second order) does not hold a first-order posture offset. The subsequent
     * bounded fit corrects the task within the same tolerance.
     *
     * Coordinates are the native independent twist coordinates θ = 2 atan(q_axis /
     * w) owned by projectPhysicalJointRotation. The Jacobian uses central
     * differences with the error-optimal step ε^(1/3); its truncation and rounding
     * noise is of relative order ε^(2/3), far below the tolerance budget, so
     * numerically null directions always return. ROM projection follows the
     * update.
     */
    if (fixed.tolerance <= 0)
      return (): Record<string, IAutoMovieRigidTransform> => {
      throw new Error("Invalid support redundancy tolerance");
    };
    const coordinates: IResolvePhysicalSupportRedundancyCoordinate[] = [];
    for (const [at, joint] of fixed.joints.entries()) {
      if (!fixed.selected.includes(joint.child)) continue;
      for (const axis of joint.axes)
        if (axis.maximum > axis.minimum) coordinates.push({ at, joint, axis });
    }
    if (!coordinates.length)
      return ({ seed }): Record<string, IAutoMovieRigidTransform> => ({
        ...seed,
      });
    if (coordinates.length > 64)
      return (): Record<string, IAutoMovieRigidTransform> => {
      throw new Error("Support redundancy coordinate budget exceeded");
    };
    const limbs: readonly IResolvePhysicalSupportRedundancyLimb[] =
      fixed.pattern.limbs.map((limb): IResolvePhysicalSupportRedundancyLimb => ({
        bone: limb.bone,
        point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
          limb.localPoint,
        ),
        witnesses: (fixed.planted.includes(limb.bone)
          ? (limb.floorPoints ?? [])
          : []
        ).map((witness) => ({
          bone: witness.bone,
          point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
            witness.localPoint,
          ),
        })),
      }));
    const counts: readonly number[] = limbs.map(
      ({ witnesses }): number => 3 + witnesses.length,
    );
    const offsets: readonly number[] = counts.map((_, at): number =>
      counts.slice(0, at).reduce((sum, count) => sum + count, 0),
    );
    const total: number = counts.reduce((sum, count) => sum + count, 0);
    function prepareJoint(
      at: number,
    ): IResolvePhysicalSupportRedundancyJoint {
      const joint: IAutoMoviePhysicalJoint = fixed.joints[at]!;
      const descendants: readonly string[] = fixed.descendants[at]!;
      function prepareTangent(
        name: IAutoMoviePhysicalJointAxis["axis"],
      ): (values: readonly number[]) => number {
        const axis: IAutoMoviePhysicalJointAxis | undefined = joint.axes
          .filter((candidate): boolean => candidate.axis === name)
          .at(-1);
        if (axis === undefined) return () => 0;
        const index: number = coordinates.findIndex(
          (coordinate): boolean =>
            coordinate.joint === joint && coordinate.axis === axis,
        );
        const locked: number = Math.tan(axis.minimum / 2);
        return index < 0
          ? () => locked
          : (values) => Math.tan(values[index]! / 2);
      }
      const x: (values: readonly number[]) => number = prepareTangent("x");
      const y: (values: readonly number[]) => number = prepareTangent("y");
      const z: (values: readonly number[]) => number = prepareTangent("z");
      return {
        relative:
          AutoMovieEnginePhysics.preparePhysicalJointRelativeRotation(joint),
        project:
          AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation(joint),
        set: AutoMovieEnginePhysics.prepareSetPhysicalTargetJointRotation(
          joint,
          descendants,
        ),
        // Whether a probe of the joint moves a limb's endpoint or witness.
        touched: limbs.map(
          (limb): boolean =>
            descendants.includes(limb.bone) ||
            limb.witnesses.some((point): boolean =>
              descendants.includes(point.bone),
            ),
        ),
        rotation: (values) =>
          AutoMovieEngineQuaternion.normalize({
            x: x(values),
            y: y(values),
            z: z(values),
            w: 1,
          }),
      };
    }
    const probed: readonly IResolvePhysicalSupportRedundancyProbe[] =
      coordinates.map(
        ({ at, axis }): IResolvePhysicalSupportRedundancyProbe => ({
          joint: prepareJoint(at),
          angle: prepareAngle(axis),
        }),
      );
    const rebuilt: readonly IResolvePhysicalSupportRedundancyRebuild[] =
      fixed.joints.flatMap(
        (_, at): IResolvePhysicalSupportRedundancyRebuild[] => {
          const indices: number[] = coordinates.flatMap(
            (coordinate, index): number[] =>
              coordinate.at === at ? [index] : [],
          );
          return indices.length
            ? [{ joint: probed[indices[0]!]!.joint, indices }]
            : [];
        },
      );
    function limbRows(
      poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
      limb: IResolvePhysicalSupportRedundancyLimb,
    ): number[] {
      const endpoint: IAutoMovieVector3 = limb.point(poses[limb.bone]!);
      return [
        endpoint.x,
        endpoint.y,
        endpoint.z,
        ...limb.witnesses.map(
          ({ bone, point }): number => point(poses[bone]!).y,
        ),
      ];
    }
    return (
      input: Pick<
        IAutoMovieResolvePhysicalSupportRedundancy.IInput,
        "seed" | "authored"
      >,
    ): Record<string, IAutoMovieRigidTransform> => {
    // Admitted coordinates of the warm seed and of the authored anchor.
      const seed: number[] = probed.map(({ joint, angle }): number =>
        angle(joint.project(joint.relative(input.seed))),
      );
      const authored: number[] = probed.map(({ joint, angle }): number =>
        angle(joint.project(joint.relative(input.authored))),
      );
      function build(
      index: number,
      delta: number,
    ): Record<string, IAutoMovieRigidTransform> {
        const values: number[] = [...seed];
        values[index] = values[index]! + delta;
        const { joint } = probed[index]!;
        return joint.set(input.seed, joint.rotation(values));
      }
      const difference: number[] = authored.map(
        (value: number, index: number): number => value - seed[index]!,
      );
      if (difference.every((value: number): boolean => value === 0))
      return { ...input.seed };

    // Central-difference support-task Jacobian at the seed, one column per
    // coordinate. A probe moves only its joint's descendants, so a limb whose
    // endpoint and floor witnesses lie outside them reads the same poses in both
    // probes and its rows' differences are exactly zero: only the limbs the
    // probe moves are evaluated, the rest left at that zero.
      const step: number = Math.cbrt(Number.EPSILON);
      const columns: number[][] = probed.map(
      ({ joint: { touched } }, index: number): number[] => {
        const column: number[] = new Array<number>(total).fill(0);
        const plus: Record<string, IAutoMovieRigidTransform> = build(
          index,
          step,
        );
        const minus: Record<string, IAutoMovieRigidTransform> = build(
          index,
          -step,
        );
        for (const [at, limb] of limbs.entries()) {
          if (!touched[at]) continue;
          const high: number[] = limbRows(plus, limb);
          const low: number[] = limbRows(minus, limb);
          for (let row: number = 0; row < high.length; row++)
            column[offsets[at]! + row] = (high[row]! - low[row]!) / (2 * step);
        }
        return column;
      },
    );
      const design: number[][] = Array.from(
        { length: total },
        (_: unknown, row: number): number[] =>
          columns.map((column: number[]): number => column[row]!),
      );
      const decomposition: IAutoMovieSingularDecomposition =
      AutoMovieEngineMath.decomposeSingularMatrix(
        design,
        AutoMovieEnginePhysicalSingularBudget.DEFAULTS,
      );
    // Each right singular direction k moves the linearized task by
    // sigma_k * |v_k . d| along an orthonormal left direction, so returning a
    // set of directions moves it by the root-sum-square of their effects.
    // Return the cheapest directions first while that stays within the fit's
    // own residual tolerance; numerical-null directions cost nothing.
      const effects: IResolvePhysicalSupportRedundancyEffect[] =
      decomposition.singularValues.map(
        (
          singular: number,
          column: number,
        ): { column: number; projection: number; effect: number } => {
          const projection: number = decomposition.rightColumns[column]!.reduce(
            (sum: number, component: number, index: number): number =>
              sum + component * difference[index]!,
            0,
          );
          return { column, projection, effect: Math.abs(singular * projection) };
        },
      );
      effects.sort(
      (a: (typeof effects)[number], b: (typeof effects)[number]): number =>
        a.effect - b.effect || a.column - b.column,
    );
      let spent: number = 0;
      const update: number[] = [...difference];
      for (const entry of effects) {
        const cost: number = Math.hypot(spent, entry.effect);
        if (cost <= fixed.tolerance) {
          spent = cost;
          continue;
        }

      // This and every costlier direction keep the warm task-space choice.
        const basis: number[] = decomposition.rightColumns[entry.column]!;
        for (let index: number = 0; index < update.length; index++)
        update[index] = update[index]! - basis[index]! * entry.projection;
        spent = Infinity;
      }
      const values: number[] = seed.map(
        (value: number, index: number): number => value + update[index]!,
      );

    // Rebuild changed joints parent-first; the ROM projection admits each result.
      let result: Record<string, IAutoMovieRigidTransform> = {
        ...input.seed,
      };
      for (const { joint, indices } of rebuilt)
      if (indices.some((index): boolean => update[index] !== 0))
        result = joint.set(result, joint.project(joint.rotation(values)));
      return result;
    };
  }

  /**
   * A step timed from a moment again: its start moved there and its end with
   * it, keeping its duration. A request not yet lifted keeps being timed from
   * now until it lifts, and is timed from its lift-off then.
   *
   * @param step The step.
   * @param seconds The new start, local seconds.
   * @returns A new step; the input is unchanged.
   */
  export function prepareRetimePhysicalRecoveryStep(
    step: IAutoMovieStepPlanner.IStep,
  ): (t: number) => IAutoMovieStepPlanner.IStep {
    /*
     * A step timed from a moment again: its start moved there and its end with it,
     * keeping its duration. A request not yet lifted keeps being timed from now
     * until it lifts, and is timed from its lift-off then.
     * Parameter step: The step.
     * Parameter seconds: The new start, local seconds.
     * Returns: A new step; the input is unchanged.
     */
    const duration: number = step.end - step.start;
    return (t: number): IAutoMovieStepPlanner.IStep => ({
      ...step,
      end: t + duration,
      start: t,
    });
  }

  /**
   * Local accumulating appearance weight at an actual provider surface point.
   * Provider-owned colour/roughness channels consume this scalar. Each contact
   * centre is supplied in the same current provider frame as the sample, so
   * skin marks follow the struck region through later articulation. Engine does
   * not choose a whole-part tint or assert a medical bruise model.
   */
  export function prepareSampleContactSurfaceResponse(
    fixed: Omit<
      IAutoMovieSampleContactSurfaceResponse.IInput,
      "time" | "point" | "center"
    >,
  ): (
    input: Pick<
      IAutoMovieSampleContactSurfaceResponse.IInput,
      "time" | "point" | "center"
    >,
  ) => number {
    const { radius, weightPerImpulse, decayDuration: decaySeconds } = fixed;
    const refused: boolean =
      radius <= 0 || weightPerImpulse < 0 || decaySeconds <= 0;
    const contacts: readonly ISampleContactSurfaceResponseContact[] =
      fixed.contacts.map((receipt): ISampleContactSurfaceResponseContact => ({
        receipt,
        events:
          AutoMovieEnginePhysics.prepareSamplePhysicalContactEvents(receipt),
        geometric: fixed.geometricImpulses[receipt.id],
      }));
    return (
      input: Pick<
        IAutoMovieSampleContactSurfaceResponse.IInput,
        "time" | "point" | "center"
      >,
    ): number => {
      const t: number = input.time;
    /*
     * Local accumulating appearance weight at an actual provider surface point.
     * Provider-owned colour/roughness channels consume this scalar. Each contact
     * centre is supplied in the same current provider frame as the sample, so skin
     * marks follow the struck region through later articulation. Engine does not
     * choose a whole-part tint or assert a medical bruise model.
     */
      if (t < 0 || refused)
      throw new Error("Invalid contact surface response time, radius or weights");
      let weight: number = 0;
      for (const { receipt, events, geometric } of contacts) {
        for (const event of events(t)) {
          const impulse: number | undefined =
          event.source === "solver" ? event.impulse! : geometric;
          if (impulse === undefined || impulse < 0)
          throw new Error(
            `Surface response requires an impulse for ${receipt.id}`,
          );
          const distance: number = AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(input.point, input.center(event)),
          );
          if (distance >= radius) continue;
          const relative: number = distance / radius;
          const localized: number = (1 - relative * relative) ** 2;
          weight +=
          impulse *
          weightPerImpulse *
          localized *
          Math.exp(-(t - event.start) / decaySeconds);
        }
      }
      return Math.min(1, weight);
    };
  }

  /**
   * Admit a contact receipt and return completed measurements no later than the
   * nonnegative film second. The default Infinity reads the whole valid
   * episode. Geometric events carry no solved impulse or completed solver
   * samples. A malformed receipt or cutoff throws before the caller receives
   * any events.
   */
  export function prepareSamplePhysicalContactEvents(
    receipt: IAutoMovieContactReceipt,
  ): (t?: number) => IAutoMovieContactReceipt[] {
    const fault: ReturnType<typeof contactReceiptFault> =
      contactReceiptFault(receipt);
    const snapshot: IAutoMovieContactReceipt | undefined =
      fault === null ? structuredClone(receipt) : undefined;
    const completed: readonly IAutoMovieContactReceipt[] =
      snapshot === undefined
        ? []
        : snapshot.samples === undefined || snapshot.source === "geometric"
          ? [snapshot]
          : snapshot.samples.map(
              (sample): IAutoMovieContactReceipt => ({
                ...snapshot,
                ...sample,
                end: sample.start,
                samples: undefined,
              }),
            );
    const after: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        completed.length,
        (index: number): number => completed[index]!.start,
      );
    return (t: number = Infinity): IAutoMovieContactReceipt[] => {
    /*
     * Admit a contact receipt and return completed measurements no later than the
     * nonnegative film second. The default Infinity reads the whole valid episode.
     * Geometric events carry no solved impulse or completed solver samples. A
     * malformed receipt or cutoff throws before the caller receives any events.
     */
      if (!(t >= 0)) throw new Error("Invalid causal contact event");
      switch (fault) {
        case "identity":
          throw new Error("Invalid contact event identity");
        case "episode":
          throw new Error("Invalid causal contact event");
        case "geometric-impulse":
        case "geometric-samples":
          throw new Error("Geometric contact cannot assert solved impulses");
        case "solver-impulse":
          throw new Error("Invalid solver contact impulse");
        case "sample":
          throw new Error("Invalid completed contact sample");
        case null:
          break;
      }

      return structuredClone(completed.slice(0, after(t)));
    };
  }

  /**
   * Sample the declared recovery trajectory and its derivative at one clock,
   * independently of native control or cache-frame ownership.
   */
  export function prepareSamplePhysicalRecoveryGoal(
    fixed: Pick<
      IAutoMovieSamplePhysicalRecoveryGoal.IInput,
      "swing" | "height"
    >,
  ): (
    input: Pick<
      IAutoMovieSamplePhysicalRecoveryGoal.IInput,
      "point" | "velocity" | "time"
    >,
  ) => IAutoMovieSamplePhysicalRecoveryGoal.IResult {
    /*
     * Sample the declared recovery trajectory and its derivative at one clock,
     * independently of native control or cache-frame ownership.
     */
    const { start, end, from, to }: IAutoMovieStepPlanner.IStep = fixed.swing;
    const { height } = fixed;
    const duration: number = end - start;
    const square: number = duration * duration;
    const spanX: number = to.point[0] - from.point[0];
    const spanZ: number = to.point[1] - from.point[1];
    const descent: number = (2 * height) / duration;
    const swing: ReturnType<typeof AutoMovieEngineStepPlanner.prepareSwing> =
      AutoMovieEngineStepPlanner.prepareSwing(from, to, height);
    return (
      input: Pick<
        IAutoMovieSamplePhysicalRecoveryGoal.IInput,
        "point" | "velocity" | "time"
      >,
    ): IAutoMovieSamplePhysicalRecoveryGoal.IResult => {
      const t: number = input.time;
      const ratio: number = Math.max(0, Math.min(1, (t - start) / duration));
      const placement: IAutoMovieStepPlanner.IPlacement = swing(ratio);
      const inside: boolean = ratio > 0 && ratio < 1;
      const rate: number = inside
        ? (30 * ratio ** 2 * (1 - ratio) ** 2) / duration
        : 0;
    // The clearance leaves and meets the baseline at rest, h 16 (p (1 - p))^2:
    // its speed vanishes at both ends and its height stays well clear through
    // the swing (Khadiv et al. 2017, Section III-C: strictly positive height),
    // peaking at h at mid-swing. Its acceleration peaks at
    // `AutoMovieEnginePhysicalBalance.CLEARANCE` h / T^2 at lift-off and touchdown.
      const u: number = ratio * (1 - ratio);
      const clearance: number = height * 16 * u * u;
      const lift: number = inside
        ? (height * 32 * u * (1 - 2 * ratio)) / duration
        : 0;
      const bend: number = inside
        ? (height * 32 * ((1 - 2 * ratio) ** 2 - 2 * u)) / square
        : 0;
    // The quintic's second derivative, 60p - 180p^2 + 120p^3, over T^2: the
    // swing's horizontal acceleration, fed forward by its tracking.
      const curve: number = inside
        ? (60 * ratio - 180 * ratio ** 2 + 120 * ratio ** 3) / square
        : 0;
    // Past the swing's end the foot keeps descending, at the clearance's mean
    // speed over its half, 2 h / T, until it strikes the floor (Yin, Loken and
    // van de Panne 2007, Section 3.1).
      const late: number = Math.max(0, t - end);
      return {
        point: {
          x: placement.point[0],
          y: input.point.y + clearance - descent * late,
          z: placement.point[1],
        },
        velocity: {
          x: spanX * rate,
          y: input.velocity.y + (inside ? lift : late > 0 ? -descent : 0),
          z: spanZ * rate,
        },
        acceleration: {
          x: spanX * curve,
          y: bend,
          z: spanZ * curve,
        },
      };
    };
  }

  /**
   * Replay a support's actual controller ownership and accepted goal adjustment
   * at one second. Completed future landings cannot alter an earlier sample;
   * authored handoffs end endpoint ownership while retaining the independently
   * adopted body displacement.
   */
  export function prepareSamplePhysicalRecoverySupport(
    bone: string,
  ): (
    state: IAutoMoviePhysicalRecoveryState | undefined,
    t: number,
  ) => IAutoMovieSamplePhysicalRecoverySupport.IResult {
    const swing: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalRecoveryLimbSwing
    > = AutoMovieEnginePhysics.preparePhysicalRecoveryLimbSwing(bone);
    return (
      state: IAutoMoviePhysicalRecoveryState | undefined,
      t: number,
    ): IAutoMovieSamplePhysicalRecoverySupport.IResult => {
    /*
     * Replay a support's actual controller ownership and accepted goal adjustment
     * at one second. Completed future landings cannot alter an earlier sample;
     * authored handoffs end endpoint ownership while retaining the independently
     * adopted body displacement.
     */
      const landings: NonNullable<IAutoMoviePhysicalRecoveryState["landings"]> =
      state?.landings?.filter(
        (
          landing: NonNullable<
            IAutoMoviePhysicalRecoveryState["landings"]
          >[number],
        ): boolean => landing.time <= t,
      ) ?? [];
      const root: IAutoMovieVector3 = landings.at(-1)?.rootOffset ?? {
      x: 0,
      y: 0,
      z: 0,
    };
      const last: (typeof landings)[number] | undefined = [...landings]
      .reverse()
      .find(
        (landing: (typeof landings)[number]): boolean => landing.bone === bone,
      );
      const handed: boolean =
      state?.handoffs?.some(
        (
          handoff: NonNullable<
            IAutoMoviePhysicalRecoveryState["handoffs"]
          >[number],
        ): boolean =>
          handoff.bone === bone &&
          handoff.time <= t &&
          handoff.time >= (last?.time ?? -Infinity),
      ) ?? false;
      const step: NonNullable<typeof state>["steps"][number] | undefined =
      state &&
      [...state.steps]
        .reverse()
        .find(
          (candidate: NonNullable<typeof state>["steps"][number]): boolean =>
            candidate.bone === bone && candidate.start <= t,
        );
      return {
      active:
        !!step &&
        t <
          (step.resolved?.time ??
            (swing(state)?.start === step.start
              ? Infinity
              : step.end)),
      offset: { ...(!handed && last?.offset ? last.offset : root) },
    };
    };
  }

  /**
   * Apply implicit Kelvin-Voigt surface impulses to the sensor overlaps of the
   * world's last step. A compliant surface is a sensor collider; its rigid
   * core, a separate collider at the declared compression limit, takes part in
   * the rigid solve instead.
   *
   * Each overlapping pair with a compliant first surface (`surfaces`, the lower
   * collider order first) is measured once at the current poses by convex
   * signed distance (`physicalShapePairContact`); a pair that has separated, or
   * whose surfaces belong to one scene body, gets nothing. The normal impulse
   * `j` solves the implicit law over the substep `dt`, with the two compliances
   * `c_a`, `c_b` in series, the compliance-weighted damping `c_d` and the
   * effective inverse mass `w` of both bodies at the witness midpoint along the
   * normal: `j = (dt d + dt (dt + c_d) v_n) / (c_a + c_b + dt (dt + c_d) w)`,
   * evaluated in compliance-normalized form and clamped at zero, where `d` is
   * the depth and `v_n` the approach speed. Coulomb friction opposes the
   * tangential slip, bounded by the mean friction times `j` and by the impulse
   * that stops the slip. Each dynamic body receives the combined impulse times
   * its surface's response gain, the first body along the normal's reverse; a
   * kinematic body receives none. The next step integrates the response.
   *
   * @param world The world, after a step; its sensor overlaps and bodies.
   * @param surfaces Each bound collider's compliance (m/N), damping (s),
   *   friction and gain, by handle.
   * @param seconds Seconds that stamp the measurements.
   * @param dt The substep, seconds.
   * @returns One measurement per responding pair: the handles, point, normal
   *   from the first toward the second, impulse (N s), the normal impulse each
   *   side received, and the separation (m).
   */
  /** Solve a positive-definite dense quadratic program by active set. */
  export function solveDenseActiveSet(
    problem: AutoMovieEnginePhysics.ISolveDenseActiveSetProblem,
  ): number[] | null {
    /*
     * A small dense strictly convex quadratic program, `min 1/2 x^T H x - h^T x`
     * subject to `A x <= b`, the form IHMC's `ICPControllerQPSolver` hands its
     * dense Goldfarb-Idnani solver (`JavaQuadProgSolver`, Apache-2.0), solved by
     * the same dual method on an exact change of variables: with the Cholesky
     * factor `H = L L^T` and `y = L^T x` the program is `min 1/2 y^T y - (L^-1 h)^T
     * y` subject to `(A L^-T) y <= b`, whose identity objective
     * `solveXpbdDualActiveSet` takes (Goldfarb and Idnani 1983), and `x = L^-T y`.
     * The change of variables is a bijection, so the minimizer is the dense
     * program's own.
     * Parameter problem: The objective's symmetric positive definite matrix and linear
     * term, and the inequality rows `a x <= b`.
     * Returns: The minimizer, or null when the matrix is not positive definite, the
     * rows are infeasible or the method does not finish within its bound.
     */
    const n: number = problem.linear.length;

    // H = L L^T, lower triangular L (Cholesky-Banachiewicz).
    const l: number[][] = Array.from({ length: n }, (): number[] =>
      new Array<number>(n).fill(0),
    );
    for (let i: number = 0; i < n; i++)
      for (let j: number = 0; j <= i; j++) {
        let sum: number = problem.quadratic[i]![j]!;
        for (let k: number = 0; k < j; k++) sum -= l[i]![k]! * l[j]![k]!;
        if (i === j) {
          if (sum <= 0) return null;
          l[i]![i] = Math.sqrt(sum);
        } else l[i]![j] = sum / l[j]![j]!;
      }

    // L^-1 v by forward substitution.
    function forward(v: readonly number[]): number[] {
      const out: number[] = new Array<number>(n).fill(0);
      for (let i: number = 0; i < n; i++) {
        let sum: number = v[i]!;
        for (let k: number = 0; k < i; k++) sum -= l[i]![k]! * out[k]!;
        out[i] = sum / l[i]![i]!;
      }
      return out;
    }
    const linear: number[] = forward(problem.linear).map(
      (value: number): number => -value,
    );

    // a x <= b becomes (L^-1 a^T)^T y <= b, written -(...) y >= -b.
    const inequalities: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] =
      problem.rows.map(
        (
          row: AutoMovieEnginePhysics.ISolveDenseActiveSetRow,
        ): AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow => ({
          indices: Array.from(
            { length: n },
            (_: unknown, i: number): number => i,
          ),
          weights: forward(row.a).map((value: number): number => -value),
          value: -row.b,
        }),
      );
    const solved: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetResult | null =
      AutoMovieEnginePhysics.solveXpbdDualActiveSet({
        diagonal: new Array<number>(n).fill(1),
        linear,
        equalities: [],
        inequalities,
        prefer: [],
      });
    if (!solved) return null;

    // x = L^-T y by backward substitution.
    const x: number[] = new Array<number>(n).fill(0);
    for (let i: number = n - 1; i >= 0; i--) {
      let sum: number = solved.primal[i]!;
      for (let k: number = i + 1; k < n; k++) sum -= l[k]![i]! * x[k]!;
      x[i] = sum / l[i]![i]!;
    }
    return x;
  }

  /** Solve a diagonal XPBD quadratic program with its warm active set. */
  export function solveXpbdDualActiveSet(
    problem: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetProblem,
  ): AutoMovieEnginePhysics.ISolveXpbdDualActiveSetResult | null {
    /*
     * A small dense convex quadratic program by the dual active-set method of
     * Goldfarb and Idnani (1983, "A numerically stable dual method for solving
     * strictly convex quadratic programs", Mathematical Programming 27): `min 1/2
     * x^T diag(g) x + c^T x` subject to equality rows `a x = v` and inequality rows
     * `a x >= v`, with every `g_i > 0`.
     *
     * The method starts at the unconstrained minimum, which is dual feasible, and
     * adds violated rows one at a time, keeping the multipliers of the active
     * inequalities nonnegative: a full step makes the added row active, a partial
     * step drops the active row whose multiplier reached zero first. It keeps `J =
     * L^-T Q` and the upper triangle `R` of `J^T N = [R; 0]` (`L` the Cholesky
     * factor of the objective's diagonal, `N` the active rows) by Givens rotations,
     * so adding or dropping a row costs `O(n^2)`. Equalities are added first and
     * never dropped; one whose row lies in the span of the rows already active is
     * left out, since it holds with them or not at all.
     *
     * The previous solve's active inequalities warm-start the next: among the
     * violated rows the method picks a preferred one first (any violated row is a
     * valid choice of the dual method), so a solve whose active set did not change
     * adds exactly those rows and drops none. The objective's diagonal factor `L`
     * is the same for every solve of one diagonal.
     * Parameter problem: The objective, the rows and the preferred inequalities.
     * Returns: The minimizer and its active inequalities, or null when the rows are
     * infeasible or the method does not finish within its bound.
     */
    const n: number = problem.diagonal.length;
    const j: Float64Array[] = Array.from(
      { length: n },
      (_: unknown, row: number): Float64Array => {
        const line: Float64Array = new Float64Array(n);
        line[row] = 1 / Math.sqrt(problem.diagonal[row]!);
        return line;
      },
    );
    const r: Float64Array[] = Array.from(
      { length: n },
      (): Float64Array => new Float64Array(n),
    );
    const x: Float64Array = Float64Array.from(
      problem.linear,
      (value: number, i: number): number => -value / problem.diagonal[i]!,
    );
    const active: number[] = [];
    const u: number[] = [];
    const normals: Float64Array[] = [];
    const values: number[] = [];
    const d: Float64Array = new Float64Array(n);
    const z: Float64Array = new Float64Array(n);
    const change: Float64Array = new Float64Array(n);

    function dense(
      row: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow,
    ): Float64Array {
      const values: Float64Array = new Float64Array(n);
      for (let k: number = 0; k < row.indices.length; ++k)
        values[row.indices[k]!]! += row.weights[k]!;
      return values;
    }
    // A dense row's nonzero entries in ascending order: the products the
    // dense inner products add, the zero ones adding nothing.
    function support(a: Float64Array): number[] {
      const at: number[] = [];
      for (let i: number = 0; i < n; ++i) if (a[i] !== 0) at.push(i);
      return at;
    }
    function slack(
      row: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow,
    ): number {
      let sum: number = -row.value;
      for (let k: number = 0; k < row.indices.length; ++k)
        sum += row.weights[k]! * x[row.indices[k]!]!;
      return sum;
    }
    // The rounding scale of a row's value at x: gamma_m (|v| + |a|^T |x|),
    // m the inner product's length (Higham 2002, sec. 3.1).
    function rounding(
      row: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow,
    ): number {
      let sum: number = Math.abs(row.value);
      for (let k: number = 0; k < row.indices.length; ++k)
        sum += Math.abs(row.weights[k]! * x[row.indices[k]!]!);
      return (row.indices.length + 1) * Number.EPSILON * sum;
    }
    // d = J^T a, z = J2 d2 (the step direction), change = R^-1 d1 (the
    // multipliers' change); returns d2^T d2 = z^T a. J^T a reads only a's
    // nonzero entries (`support`), in the dense product's order, so it costs
    // O(n nnz) rather than O(n^2) (Goldfarb and Idnani 1983, sec. 4, d = J^T n+).
    function direction(a: Float64Array, at: readonly number[]): number {
      const q: number = active.length;
      // Each entry's terms are added in the same order as a column-by-column
      // product, row by row, so the loops run along J's stored rows.
      d.fill(0);
      for (const row of at) {
        const line: Float64Array = j[row]!;
        const coefficient: number = a[row]!;
        for (let col: number = 0; col < n; ++col)
          d[col]! += line[col]! * coefficient;
      }
      let outside: number = 0;
      for (let col: number = q; col < n; ++col) outside += d[col]! * d[col]!;
      for (let row: number = 0; row < n; ++row) {
        const line: Float64Array = j[row]!;
        let sum: number = 0;
        for (let col: number = q; col < n; ++col) sum += line[col]! * d[col]!;
        z[row] = sum;
      }
      for (let i: number = q - 1; i >= 0; --i) {
        let sum: number = d[i]!;
        for (let k: number = i + 1; k < q; ++k) sum -= r[i]![k]! * change[k]!;
        change[i] = sum / r[i]![i]!;
      }
      return outside;
    }
    // Whether a's component outside the active rows' span, in the
    // objective's metric, is at most `share` of a.
    function dependent(outside: number, share: number): boolean {
      let all: number = 0;
      for (let col: number = 0; col < n; ++col) all += d[col]! * d[col]!;
      return outside <= share * share * all;
    }
    // Rotate d's tail onto its q-th entry, carrying J, and append it to R.
    function add(): void {
      const q: number = active.length;
      // The rotations depend on d alone, so they are found first and then
      // carried along each of J's rows in the same order.
      const rotations: number[] = [];
      for (let col: number = n - 1; col > q; --col) {
        const length: number = Math.hypot(d[col - 1]!, d[col]!);
        if (length === 0) continue;
        rotations.push(col, d[col - 1]! / length, d[col]! / length);
        d[col - 1] = length;
        d[col] = 0;
      }
      rotate(rotations, -1);
      for (let row: number = 0; row <= q; ++row) r[row]![q] = d[row]!;
    }
    // Drop the active row at position l and restore R's triangle.
    function drop(l: number): void {
      const q: number = active.length;
      if (active[l]! >= 0) holding[active[l]!] = 0;
      active.splice(l, 1);
      u.splice(l, 1);
      normals.splice(l, 1);
      values.splice(l, 1);
      for (let col: number = l; col < q - 1; ++col)
        for (let row: number = 0; row < q; ++row)
          r[row]![col] = r[row]![col + 1]!;
      for (let row: number = 0; row < q; ++row) r[row]![q - 1] = 0;
      // R's rotations depend on R alone, so J's are carried after them, along
      // each of its rows in the same order.
      const rotations: number[] = [];
      for (let col: number = l; col < q - 1; ++col) {
        const length: number = Math.hypot(r[col]![col]!, r[col + 1]![col]!);
        if (length === 0) continue;
        const cos: number = r[col]![col]! / length;
        const sin: number = r[col + 1]![col]! / length;
        for (let k: number = col; k < q - 1; ++k) {
          const first: number = r[col]![k]!;
          const second: number = r[col + 1]![k]!;
          r[col]![k] = cos * first + sin * second;
          r[col + 1]![k] = -sin * first + cos * second;
        }
        rotations.push(col, cos, sin);
      }
      rotate(rotations, 0);
    }
    // Givens rotations of J's column pairs (col + offset, col + offset + 1)
    // for each (col, cos, sin) in order, applied row by row (Golub and Van
    // Loan 2013, sec. 5.1.8).
    function rotate(rotations: readonly number[], offset: number): void {
      if (rotations.length === 0) return;
      for (let row: number = 0; row < n; ++row) {
        const line: Float64Array = j[row]!;
        for (let k: number = 0; k < rotations.length; k += 3) {
          const lower: number = rotations[k]! + offset;
          const cos: number = rotations[k + 1]!;
          const sin: number = rotations[k + 2]!;
          const first: number = line[lower]!;
          const second: number = line[lower + 1]!;
          line[lower] = cos * first + sin * second;
          line[lower + 1] = -sin * first + cos * second;
        }
      }
    }
    // The duality gap of x and the multipliers: the primal objective less the
    // Lagrangian dual `q(u) = u^T v - 1/2 (A^T u - c)^T G^-1 (A^T u - c)`,
    // which bounds the optimum from below for any u with nonnegative
    // inequality entries, so a small gap certifies x as the optimum.
    function certified(): boolean {
      let primal: number = 0;
      const gradient: Float64Array = Float64Array.from(
        problem.linear,
        (value: number): number => -value,
      );
      let dual: number = 0;
      for (let k: number = 0; k < normals.length; ++k) {
        if (active[k]! >= 0 && u[k]! < 0) return false;
        const a: Float64Array = normals[k]!;
        for (let i: number = 0; i < n; ++i) gradient[i]! += u[k]! * a[i]!;
        dual += u[k]! * values[k]!;
      }
      for (let i: number = 0; i < n; ++i) {
        primal +=
          0.5 * problem.diagonal[i]! * x[i]! * x[i]! + problem.linear[i]! * x[i]!;
        dual -= (0.5 * gradient[i]! * gradient[i]!) / problem.diagonal[i]!;
      }
      return (
        primal - dual <=
        Math.sqrt(Number.EPSILON) * Math.max(Math.abs(primal), Math.abs(dual))
      );
    }
    function step(length: number): void {
      for (let i: number = 0; i < n; ++i) x[i]! += length * z[i]!;
      for (let i: number = 0; i < u.length; ++i) u[i]! -= length * change[i]!;
    }

    // Equalities: full steps, never dropped; a dependent one is left out and
    // checked at the end.
    const omitted: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] = [];
    for (const row of problem.equalities) {
      const a: Float64Array = dense(row);
      const outside: number = direction(a, support(a));
      if (dependent(outside, Math.sqrt(Number.EPSILON))) {
        omitted.push(row);
        continue;
      }
      const length: number = -slack(row) / outside;
      step(length);
      add();
      active.push(-1);
      u.push(length);
      normals.push(a);
      values.push(row.value);
    }
    const equalities: number = active.length;

    // Whether each inequality is active.
    const holding: Uint8Array = new Uint8Array(problem.inequalities.length);
    const norms: readonly number[] = problem.inequalities.map((row): number =>
      Math.hypot(...row.weights),
    );
    const preferred: readonly boolean[] = problem.inequalities.map(
      (_, i): boolean => problem.prefer.includes(i),
    );
    const limit: number =
      10 * (problem.equalities.length + problem.inequalities.length + 1);
    for (let round: number = 0; round < limit; ++round) {
      let pick: number = -1;
      let worst: number = 0;
      let preferredPick: boolean = false;
      problem.inequalities.forEach(
        (
          row: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow,
          i: number,
        ): void => {
          if (holding[i] === 1) return;
          const value: number = slack(row);
          if (value >= -rounding(row)) return;
          const measure: number = value / norms[i]!;
          const favoured: boolean = preferred[i]!;
          if (
            pick < 0 ||
            (favoured && !preferredPick) ||
            (favoured === preferredPick && measure < worst)
          ) {
            pick = i;
            worst = measure;
            preferredPick = favoured;
          }
        },
      );
      if (pick < 0)
        // The answer is accepted as the optimum only with its certificate, a
        // duality gap within sqrt(eps) of the objective, which rounding on a
        // nearly degenerate active set can lose. A left-out equality holds with the rows it depends on only
        // when they are consistent: its value must vanish to sqrt(eps) of its
        // magnitude, the scale the caller's rows are told independent at.
        return certified() &&
          omitted.every(
            (row: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow): boolean =>
              Math.abs(slack(row)) <=
              Math.sqrt(Number.EPSILON) *
                (rounding(row) / ((row.indices.length + 1) * Number.EPSILON)),
          )
          ? {
              primal: Array.from(x),
              active: active.filter((i: number): boolean => i >= 0),
            }
          : null;
      const row: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow =
        problem.inequalities[pick]!;
      const a: Float64Array = dense(row);
      const at: number[] = support(a);
      let multiplier: number = 0;
      for (;;) {
        if (++round > limit) return null;
        const outside: number = direction(a, at);
        let partial: number = Infinity;
        let leaving: number = -1;
        for (let k: number = equalities; k < active.length; ++k)
          if (change[k]! > 0 && u[k]! / change[k]! < partial) {
            partial = u[k]! / change[k]!;
            leaving = k;
          }
        const full: number = dependent(outside, n * Number.EPSILON)
          ? Infinity
          : -slack(row) / outside;
        const length: number = Math.min(partial, full);
        if (length === Infinity) return null;
        if (full === Infinity) {
          for (let i: number = 0; i < u.length; ++i) u[i]! -= length * change[i]!;
          multiplier += length;
          drop(leaving);
          continue;
        }
        step(length);
        multiplier += length;
        if (length === full) {
          add();
          active.push(pick);
          holding[pick] = 1;
          u.push(multiplier);
          normals.push(a);
          values.push(row.value);
          break;
        }
        drop(leaving);
      }
    }
    return null;
  }

  /** Freeze a contact patch and return its signed-separation linearization. */
  export function prepareLinearizePhysicalSeparation(
    geometry: IAutoMoviePreparePhysicalGeometry.IQueries,
    a: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">,
    b: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">,
  ): (
    poseA: IAutoMovieRigidTransform,
    poseB: IAutoMovieRigidTransform,
    measured?: ReturnType<IAutoMoviePreparePhysicalGeometry.IQueries["contact"]>,
  ) => (
    first: IAutoMovieRigidTransform,
    second: IAutoMovieRigidTransform,
  ) => number {
    const supportA: ReturnType<typeof preparePhysicalShapeSupport> =
      preparePhysicalShapeSupport(a.shape);
    const supportB: ReturnType<typeof preparePhysicalShapeSupport> =
      preparePhysicalShapeSupport(b.shape);
    const side = prepareSide(
      preparePhysicalShapeContactFeatureAtBand(a.shape),
      preparePhysicalShapeContactFeatureAtBand(b.shape),
    );
    const readContact = preparePhysicalGeometryContact(
      geometry,
      preparePhysicalGeometryShape(geometry, a),
      preparePhysicalGeometryShape(geometry, b),
    );
    return (
      acceptedA: IAutoMovieRigidTransform,
      acceptedB: IAutoMovieRigidTransform,
      measured?: ReturnType<IAutoMoviePreparePhysicalGeometry.IQueries["contact"]>,
    ) => {
    /*
     * Freeze the current separating normal and the bone-local witnesses of the
     * contact patch for a Jacobian probe. Each patch point's separation moves by n
     * dot (Jb-Ja), as derived in Drake's CalcDistanceDerivatives (bdcd5ff,
     * distance_constraint_utilities.cc); the row is the least of them, the
     * separation of the patch point that presses deepest. Two faces touching along
     * a patch (Ericson, "Real-Time Collision Detection", 2005, sec. 5.5; Gregorius,
     * "Robust Contact Creation for Physics Simulations", GDC 2015) deepen at the
     * patch corner a relative turn drives in, which one witness cannot see; a
     * vertex or crossing-edge contact has one point and keeps its exact derivative.
     * The patch is `physicalShapeContactManifold`'s, counting features tied up to
     * the roundoff of the poses: the square root of the double-precision epsilon
     * times the metre scale of the pair's positions. Without a patch point, the
     * measured witnesses are the one point. When pushing the pair apart the other
     * way along the same axis needs the same depth (two bars crossing at equal
     * centres), the signed distance has a kink there: the other side is modelled
     * the same way and the row is the greater of the two, the signed distance's own
     * first-order form, a maximum over separating directions. The row is piecewise
     * linear in the poses where a patch has several points or both sides tie; the
     * articulated solver reads its slope on each side (solvePhysicalTargetForest).
     * Native signed distance remains the nonlinear merit; this model neither moves
     * a body nor reports clearance or an impulse. Inactive pairs have a zero row. A
     * supplied measurement must belong to these exact colliders and poses; null
     * retains the already measured inactive pair without querying it again.
     */
      const receipt: ReturnType<
      IAutoMoviePreparePhysicalGeometry.IQueries["contact"]
    > =
      measured === undefined ? readContact(acceptedA, acceptedB, 0) : measured;
      if (!receipt || receipt.separation >= 0) return (): number => 0;
      const scale: number = Math.max(
        1,
        AutoMovieEngineVector3.length(acceptedA.position),
        AutoMovieEngineVector3.length(acceptedB.position),
      );
      const band: number = Math.sqrt(Number.EPSILON) * scale;
      const sides: AutoMovieEnginePhysics.IPhysicalSeparationSide[] = [
        side(acceptedA, acceptedB, receipt.normal, band, receipt.separation, [
          {
            pointA: AutoMovieEngineVector3.subtract(
              receipt.point,
              AutoMovieEngineVector3.scale(
                receipt.normal,
                receipt.separation / 2,
              ),
            ),
            pointB: AutoMovieEngineVector3.add(
              receipt.point,
              AutoMovieEngineVector3.scale(
                receipt.normal,
                receipt.separation / 2,
              ),
            ),
          },
        ]),
      ];
    // Pushed out the other way along the same axis, the pair may need the
    // same depth: the signed distance then has a kink, and both sides model it.
      const opposite: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        receipt.normal,
        -1,
      );
      const gap: number =
      AutoMovieEngineVector3.dot(
        opposite,
        supportB(acceptedB, receipt.normal),
      ) - AutoMovieEngineVector3.dot(opposite, supportA(acceptedA, opposite));
      if (Math.abs(gap - receipt.separation) <= band) {
        const other: AutoMovieEnginePhysics.IPhysicalSeparationSide = side(
          acceptedA,
          acceptedB,
          opposite,
          band,
          gap,
          [],
        );
        if (other.witnesses.length) sides.push(other);
      }
      const models: readonly ILinearizePhysicalSeparationSide[] = sides.map(
        (entry): ILinearizePhysicalSeparationSide => ({
          separation: entry.separation,
          normal: entry.normal,
          witnesses: entry.witnesses.map((witness) => ({
            pointA: preparePhysicalSupportPoint(witness.localA),
            pointB: preparePhysicalSupportPoint(witness.localB),
            difference: witness.difference,
          })),
        }),
      );
      return (
      poseA: IAutoMovieRigidTransform,
      poseB: IAutoMovieRigidTransform,
    ): number =>
      Math.max(
        ...models.map(
          (entry): number =>
            entry.separation +
            Math.min(
              ...entry.witnesses.map(
                ({ pointA, pointB, difference }): number =>
                  AutoMovieEngineVector3.dot(
                    entry.normal,
                    AutoMovieEngineVector3.subtract(
                      AutoMovieEngineVector3.subtract(
                        pointB(poseB),
                        pointA(poseA),
                      ),
                      difference,
                    ),
                  ),
              ),
            ),
        ),
      );
    };
  }

  /**
   * Apply implicit Kelvin-Voigt surface impulses to the sensor overlaps of the
   * world's last step. A compliant surface is a sensor collider; its rigid
   * core, a separate collider at the declared compression limit, takes part in
   * the rigid solve instead.
   *
   * Visit overlaps in recorded order and measure each pair once by convex
   * signed distance. The first compliant collider in the pair initiates the
   * response. Separated pairs and pairs on one scene body receive no impulse.
   * The normal impulse solves the implicit law over
   * `dt`, using the two compliances in series, compliance-weighted damping and
   * effective inverse mass at the witness midpoint. Coulomb friction opposes
   * tangential slip, bounded by the mean friction times the normal impulse and
   * by the impulse that stops the slip. Dynamic bodies receive the combined
   * impulse times their surface's response gain; kinematic bodies receive none.
   * The next step integrates the response.
   *
   * @param world The world with its bound colliders.
   * @param surfaces Each bound collider's compliance (m/N), damping (s),
   *   friction and gain, by handle.
   * @param dt The substep, in seconds.
   * @returns A reader at a second. It gives one measurement per responding
   *   pair: the handles, point, normal
   *   from the first toward the second, impulse (N s), the normal impulse each
   *   side received, and the separation (m).
   */
  export function prepareSolvePhysicalCompliantContacts(
    world: AutoMovieEngineXpbdWorld,
    surfaces: readonly (
      | IAutoMovieSolvePhysicalCompliantContacts.ISurface
      | undefined
    )[],
    dt: number,
  ): (t: number) => IAutoMovieSolvePhysicalCompliantContacts.IMeasurement[] {
    const mapped: readonly AutoMovieEngineXpbdCollider[] =
      world.colliders.filter(
        (collider) => surfaces[collider.handle] !== undefined,
      );
    const prepared: (ICompliantShape | undefined)[] = [];
    if (
      mapped.some((collider) => collider.sensor) &&
      mapped.some((collider) => surfaces[collider.handle]!.compliance !== 0)
    ) {
      const hasPolytope: boolean = mapped.some(({ shape }) => !round(shape));
      for (const collider of mapped)
        prepared[collider.handle] = prepareCompliantShape(
          collider.shape,
          hasPolytope,
        );
    }
    return (
      t: number,
    ): IAutoMovieSolvePhysicalCompliantContacts.IMeasurement[] => {
      const results: IAutoMovieSolvePhysicalCompliantContacts.IMeasurement[] = [];
      const visited: Map<number, Set<number>> = new Map();
      for (const { a: first, b: second } of world.intersections()) {
        const a: IAutoMovieSolvePhysicalCompliantContacts.ISurface | undefined =
          surfaces[first.handle];
        const b: IAutoMovieSolvePhysicalCompliantContacts.ISurface | undefined =
          surfaces[second.handle];
        if (!a || !b || a.body === b.body) continue;
        const reverse: boolean = a.compliance === 0;
        if (reverse && b.compliance === 0) continue;

        // Index sorted handles as in Bullet 3.25's btHashedOverlappingPairCache.
        // Apply responses in overlap order, with the first admitted direction.
        const low: number = Math.min(first.handle, second.handle);
        const high: number = Math.max(first.handle, second.handle);
        let partners: Set<number> | undefined = visited.get(low);
        if (partners === undefined) {
          partners = new Set();
          visited.set(low, partners);
        } else if (partners.has(high)) continue;
        partners.add(high);

        const measured: IAutoMovieSolvePhysicalCompliantContacts.IMeasurement | null =
          reverse ? respond(second, first, b, a) : respond(first, second, a, b);
        if (measured !== null) results.push(measured);
      }
      return results;

      /*
       * The response of one ordered pair whose first surface is compliant; null
       * when it has none.
       */
      function respond(
        first: AutoMovieEngineXpbdCollider,
        second: AutoMovieEngineXpbdCollider,
        a: IAutoMovieSolvePhysicalCompliantContacts.ISurface,
        b: IAutoMovieSolvePhysicalCompliantContacts.ISurface,
      ): IAutoMovieSolvePhysicalCompliantContacts.IMeasurement | null {
        const handle: number = first.handle;
        const other: number = second.handle;
        const shapeA: ICompliantShape | undefined = prepared[handle];
        const shapeB: ICompliantShape | undefined = prepared[other];
        // A caller can add and step colliders after preparing this reader.
        const contact: IAutoMoviePhysicalShapePairContact =
          shapeA === undefined || shapeB === undefined
            ? AutoMovieEnginePhysics.prepareShapePairContact(
                first.shape,
                second.shape,
              )(first.bodyPose(), second.bodyPose())
            : shapeA.round !== undefined && shapeB.round !== undefined
              ? readRoundPair(
                  shapeA.round(),
                  shapeB.round(),
                  first.bodyPose(),
                  second.bodyPose(),
                )
              : readShapePairContact(
                  shapeA.convex!(),
                  shapeB.convex!(),
                  first.bodyPose(),
                  second.bodyPose(),
                );
        if (contact.distance > 0) return null;
        const parentA: AutoMovieEngineXpbdBody = first.parent();
        const parentB: AutoMovieEngineXpbdBody = second.parent();
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(contact.pointA, contact.pointB),
          0.5,
        );
        const normal: IAutoMovieVector3 = contact.normal;
        const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          parentA.velocityAtPoint(point),
          parentB.velocityAtPoint(point),
        );
        const inverse: number =
          inverseMass(parentA, point, normal) + inverseMass(parentB, point, normal);

        if (inverse <= 0) return null;

        // Normalize before adding compliances or multiplying by damping. Dividing
        // the implicit law by compliance first creates infinity/infinity for an
        // otherwise finite stiff limit; this algebra retains that finite limit.
        const compliance: number = Math.max(a.compliance, b.compliance);
        const firstWeight: number = a.compliance / compliance;
        const secondWeight: number = b.compliance / compliance;
        const damping: number =
          (firstWeight * a.damping + secondWeight * b.damping) /
          (firstWeight + secondWeight);
        const coefficient: number = dt * (dt + damping);
        const scale: number = Math.max(compliance, coefficient * inverse);
        const impulse: number = Math.max(
          0,
          ((dt / scale) * -contact.distance +
            (coefficient / scale) * AutoMovieEngineVector3.dot(velocity, normal)) /
            ((compliance / scale) * (firstWeight + secondWeight) +
              (coefficient / scale) * inverse),
        );

        if (impulse <= 0) return null;
        const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          velocity,
          AutoMovieEngineVector3.scale(
            normal,
            AutoMovieEngineVector3.dot(velocity, normal),
          ),
        );
        const speed: number = AutoMovieEngineVector3.length(tangent);
        const direction: IAutoMovieVector3 =
          speed > 0
            ? {
                x: tangent.x / speed,
                y: tangent.y / speed,
                z: tangent.z / speed,
              }
            : { x: 0, y: 0, z: 0 };
        const tangentInverse: number =
          inverseMass(parentA, point, direction) +
          inverseMass(parentB, point, direction);
        const friction: number =
          tangentInverse > 0
            ? Math.min(
                (a.friction + b.friction) * 0.5 * impulse,
                speed / tangentInverse,
              )
            : 0;
        const combined: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(normal, impulse),
          AutoMovieEngineVector3.scale(direction, friction),
        );
        const firstImpulse: IAutoMovieVector3 | null = transfer(
          parentA,
          combined,
          -a.gain,
        );
        const secondImpulse: IAutoMovieVector3 | null = transfer(
          parentB,
          combined,
          b.gain,
        );
        if (firstImpulse) parentA.applyImpulseAtPoint(firstImpulse, point);
        if (secondImpulse) parentB.applyImpulseAtPoint(secondImpulse, point);
        return {
          handle,
          other,
          time: t,
          point,
          normal,
          impulse,
          appliedImpulse: {
            a: received(firstImpulse, normal, -1),
            b: received(secondImpulse, normal, 1),
          },
          separation: contact.distance,
        };
      }
    };
  }

  /**
   * Suggest how a collision resolves: run {@link resolveImpact} for the impulse,
   * bridge it to a recoil push, and (when a struck `chain` + `skeleton` are
   * given) bound that push by joint ROM into a flinch pose via
   * {@link impactRecoil}. This is the reusable core the pipeline (and
   * {@link detectBodyCollision}) attaches to a contact warning; it wires
   * together resolveImpact and impactRecoil, whose consumer was previously
   * missing.
   */
  export function suggestCollisionResponse(
    props: IAutoMovieSuggestCollisionResponse.IProps,
  ): IAutoMovieCollisionResponse {
    /*
     * Suggest how a collision resolves: run resolveImpact for the impulse,
     * bridge it to a recoil push, and (when a struck `chain` + `skeleton` are
     * given) bound that push by joint ROM into a flinch pose via
     * impactRecoil. This is the reusable core the pipeline (and
     * detectBodyCollision) attaches to a contact warning; it wires together
     * resolveImpact and impactRecoil, whose consumer was previously missing.
     */
    const impact: IAutoMovieImpact = AutoMovieEnginePhysics.resolveImpact(
      props.a,
      props.b,
      props.normal,
    );
    const push: IAutoMovieRecoilPush = AutoMovieEnginePhysics.impulseToRecoilPush(
      impact.impulse,
      props.gainDegPerImpulse,
    );
    const recoil: IAutoMoviePose | null =
      props.chain !== undefined && props.skeleton !== undefined
        ? AutoMovieEnginePhysics.prepareImpactRecoil(
            props.chain,
            props.skeleton,
            props.falloff,
          )(push)
        : null;
    return { impact, push, recoil };
  }

  /**
   * Carry the previous local support correction through an authored change
   * instead of selecting a fresh straight-chain bend branch, then return its
   * support-task null space to the authored posture so unconstrained swivel or
   * patch yaw cannot accumulate across steps. The original world endpoints,
   * root intent and ROM remain the fitting constraints.
   */
  export function prepareWarmPhysicalSupportTargets(
    fixed: Omit<
      IAutoMovieWarmPhysicalSupportTargets.IInput,
      "targets" | "before" | "previous"
    >,
  ): (
    input: Pick<
      IAutoMovieWarmPhysicalSupportTargets.IInput,
      "targets" | "before" | "previous"
    >,
  ) => Record<string, IAutoMovieRigidTransform> {
    const joints: readonly IWarmPhysicalSupportTargetsJoint[] =
      fixed.joints.flatMap((joint, at): IWarmPhysicalSupportTargetsJoint[] =>
        fixed.selected.includes(joint.child)
          ? [
              {
                relative:
                  AutoMovieEnginePhysics.preparePhysicalJointRelativeRotation(
                    joint,
                  ),
                project:
                  AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation(
                    joint,
                  ),
                set: AutoMovieEnginePhysics.prepareSetPhysicalTargetJointRotation(
                  joint,
                  fixed.descendants[at]!,
                ),
              },
            ]
          : [],
      );
    const resolve: ReturnType<
      typeof AutoMovieEnginePhysics.prepareResolvePhysicalSupportRedundancy
    > = AutoMovieEnginePhysics.prepareResolvePhysicalSupportRedundancy(fixed);
    return (
      input: Pick<
        IAutoMovieWarmPhysicalSupportTargets.IInput,
        "targets" | "before" | "previous"
      >,
    ): Record<string, IAutoMovieRigidTransform> => {
    /*
     * Carry the previous local support correction through an authored change
     * instead of selecting a fresh straight-chain bend branch, then return its
     * support-task null space to the authored posture so unconstrained swivel or
     * patch yaw cannot accumulate across steps. The original world endpoints, root
     * intent and ROM remain the fitting constraints.
     */
      let targets: Record<string, IAutoMovieRigidTransform> = {
        ...input.targets,
      };
      for (const { relative, project, set } of joints)
      targets = set(
        targets,
        project(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.multiply(
              relative(input.targets),
              AutoMovieEngineQuaternion.inverse(relative(input.before)),
            ),
            relative(input.previous),
          ),
        ),
      );
      return resolve({ authored: input.targets, seed: targets });
    };
  }

  /**
   * Admit candidate-relative point intervals without inventing anatomy, axes or
   * a goal point.
   */
  export function admitPhysicalPointBounds(
    profiles: Readonly<Record<string, IAutoMoviePhysicalProfile>>,
    body: string,
    bounds: readonly IAutoMoviePhysicalPointBound[],
    ids: string[],
  ): void {
    /*
     * Admit candidate-relative point intervals without inventing anatomy, axes or a
     * goal point.
     */
    if (bounds.length > 256) throw new Error("Invalid point relationship budget");
    const profile: IAutoMoviePhysicalProfile | undefined = Object.hasOwn(
      profiles,
      body,
    )
      ? profiles[body]
      : undefined;
    for (const bound of bounds) {
      const point: tagPhysicalPointReference.TaggedPhysicalPointReference = tagPhysicalPointReference(
        bound.reference,
      );
      const reference: IAutoMoviePhysicalProfile | undefined = Object.hasOwn(
        profiles,
        point.body,
      )
        ? profiles[point.body]
        : undefined;
      if (
        !profile ||
        !bound.id.trim() ||
        ids.includes(bound.id) ||
        (point.type === "shape" &&
          !reference?.segments.some(
            (segment: IAutoMoviePhysicalSegment): boolean =>
              segment.bone === point.bone &&
              segment.shapes.some(
                (shape: IAutoMoviePhysicalShape): boolean =>
                  shape.id === point.shape,
              ),
          )) ||
        !reference?.segments.some(
          (segment: IAutoMoviePhysicalSegment): boolean =>
            segment.bone === point.bone,
        ) ||
        !isPhysicalActuatorChain(profile, bound.chain, bound.source.bone) ||
        Math.abs(Math.hypot(bound.axis.x, bound.axis.y, bound.axis.z) - 1) >
          1e-6 ||
        (bound.minimum === undefined && bound.maximum === undefined) ||
        (bound.minimum ?? -Infinity) > (bound.maximum ?? Infinity) ||
        bound.iterations < 1 ||
        bound.iterations > 32 ||
        bound.tolerance <= 0
      )
        throw new Error("Invalid physical point relationship");
      ids.push(bound.id);
    }
  }

  /**
   * Build the **flinch** a struck body yields under an impact: the reactive
   * `push` (a deflection driven by the impulse) propagates down a `chain` of
   * bones (from the contact bone toward the body) losing strength by `falloff`
   * each link, and **each joint only yields as far as its ROM allows**
   * ({@link IAutoMovieJointConstraint}). So what the hit _does_ to the body is
   * bounded by the same joint ranges the engine already validates against: a
   * neck can only snap so far, a spine only bend so much.
   *
   * This is the ROM-aware half of collision response: the reactive force
   * decides how hard the push is, the joint ROM decides how far the body
   * actually goes. The caller maps an {@link IAutoMovieImpact}'s impulse to the
   * `push` magnitude.
   */
  export function prepareImpactRecoil(
    chain: AutoMovieHumanoidBone[],
    skeleton: IAutoMovieSkeleton,
    falloff: number = 0.6,
  ): (push: IAutoMovieRecoilPush) => IAutoMoviePose {
    /*
     * Build the **flinch** a struck body yields under an impact: the reactive
     * `push` (a deflection driven by the impulse) propagates down a `chain` of
     * bones (from the contact bone toward the body) losing strength by `falloff`
     * each link, and **each joint only yields as far as its ROM allows**
     * (IAutoMovieJointConstraint). So what the hit _does_ to the body is
     * bounded by the same joint ranges the engine already validates against: a neck
     * can only snap so far, a spine only bend so much.
     *
     * This is the ROM-aware half of collision response: the reactive force decides
     * how hard the push is, the joint ROM decides how far the body actually goes.
     * The caller maps an IAutoMovieImpact's impulse to the `push`
     * magnitude.
     */
    if (falloff < 0 || falloff > 1)
      throw new RangeError(
        `impact recoil falloff must be within [0, 1], but was ${falloff}`,
      );

    const carriers: readonly IImpactRecoilJoint[] = chain.map(
      (bone: AutoMovieHumanoidBone, i: number): IImpactRecoilJoint => {
        const configured: IAutoMovieBone | undefined = skeleton.bones.find(
          (entry: IAutoMovieBone): boolean => entry.bone === bone,
        );
        const constraint: IAutoMovieJointConstraint | null =
          configured === undefined
            ? null
            : AutoMovieEngineKinematics.getConstraint(bone, configured.constraint);
        return {
          bone,
          constraint,
          clamp:
            constraint === null
              ? null
              : AutoMovieEngineKinematics.prepareClampJointRom(bone, constraint),
          scaled: prepareScaledPushAxis(Math.pow(falloff, i)),
        };
      },
    );
    return (push: IAutoMovieRecoilPush): IAutoMoviePose => {
      const flexion: number | null = readPushAxis(push.flexion);
      const abduction: number | null = readPushAxis(push.abduction);
      const twist: number | null = readPushAxis(push.twist);
      const joints: IAutoMovieJointPose[] = carriers.map(
        ({ bone, clamp, scaled }): IAutoMovieJointPose => {
          const recoil: IAutoMovieJointPose = {
            bone,
            flexion: scaled(flexion),
            abduction: scaled(abduction),
            twist: scaled(twist),
          };
          return clamp === null ? recoil : clamp(recoil);
        },
      );
      return { skeleton: skeleton.id, root: null, joints };
    };
  }

  /** Whether a placed shape's horizontal bounds stay inside the declared floor. */
  export function prepareInPhysicalFloorBounds(
    shape: IAutoMoviePhysicalShape,
    floor: IAutoMoviePhysicalSimulationInput.IInput["floorBounds"],
  ): (pose: IAutoMovieRigidTransform) => boolean {
    const boundsOf: ReturnType<typeof preparePhysicalShapeBounds> =
      preparePhysicalShapeBounds(shape);
    return (pose: IAutoMovieRigidTransform): boolean => {
    /*
     * Whether a placed shape's horizontal bounds stay inside the declared floor.
     */
      const bounds: IAutoMoviePhysicalShapeBounds.IResult = boundsOf(pose);
      return (
      bounds.min.x >= floor.min.x &&
      bounds.max.x <= floor.max.x &&
      bounds.min.z >= floor.min.z &&
      bounds.max.z <= floor.max.z
    );
    };
  }

  /**
   * Evaluate one scalar relationship with coherent same-body motion and an
   * actual external reference. The shape direction is converted from world to
   * bone-local coordinates.
   */
  export function preparePhysicalPointProjection(
    body: string,
    profiles: Readonly<Record<string, IAutoMoviePhysicalProfile>>,
    bound: IAutoMoviePhysicalPointBound,
  ): (
    actual: Readonly<
      Record<string, Readonly<Record<string, IAutoMovieRigidTransform>>>
    >,
    poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ) => number {
    /*
     * Evaluate one scalar relationship with coherent same-body motion and an actual
     * external reference. The shape direction is converted from world to bone-local
     * coordinates.
     */
    const source: tagPhysicalPointReference.TaggedPhysicalPointReference = tagPhysicalPointReference(
      bound.reference,
    );
    const own: boolean = source.body === body;
    function prepareReference(): (
      reference: IAutoMovieRigidTransform,
    ) => IAutoMovieVector3 {
      if (source.type !== "shape")
        return AutoMovieEnginePhysics.preparePhysicalSupportPoint(
          source.localPoint,
        );
      const anchor: ReturnType<
        typeof AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor
      > = AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(
        profiles[source.body]!.segments.find(
          (segment: IAutoMoviePhysicalSegment): boolean =>
            segment.bone === source.bone,
        )!.shapes.find(
          (shape: IAutoMoviePhysicalShape): boolean =>
            shape.id === source.shape,
        )!,
      );
      return (reference) =>
        anchor(
          reference,
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(reference.rotation),
            bound.axis,
          ),
        ).point;
    }
    const pointOf: (reference: IAutoMovieRigidTransform) => IAutoMovieVector3 =
      prepareReference();
    const bone: string = bound.source.bone;
    const sourceOf: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3 =
      AutoMovieEnginePhysics.preparePhysicalSupportPoint(
        bound.source.localPoint,
      );
    return (
      actual: Readonly<
        Record<string, Readonly<Record<string, IAutoMovieRigidTransform>>>
      >,
      poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
    ): number => {
      const reference: IAutoMovieRigidTransform | undefined = own
        ? poses[source.bone]
        : actual[source.body]?.[source.bone];
      if (!reference)
        throw new Error(
          "Point relationship is missing its actual reference: " + bound.id,
        );
      const point: IAutoMovieVector3 = pointOf(reference);
      return AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(sourceOf(poses[bone]!), point),
        bound.axis,
      );
    };
  }

  /**
   * The authored pose's centre of mass and its velocity, world: each segment's
   * centre of mass carried by its sampled authored pose, p + R c, and moving
   * with its sampled linear and angular velocity, v + w x (R c), weighted by
   * the segment's share of the body's mass.
   *
   * @param profile The body's provider profile.
   * @param goals The authored targets sampled this substep, by bone.
   * @returns The centre, metres, and its velocity, metres per second.
   */
  export function preparePhysicalAuthoredCenter(
    profile: IAutoMoviePhysicalProfile,
  ): (
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  ) => IPhysicalAuthoredCenterResult {
    const segments: readonly IPhysicalAuthoredCenterSegment[] =
      profile.segments.map(
        (segment): IPhysicalAuthoredCenterSegment => ({
          bone: segment.bone,
          centerOfMass: segment.centerOfMass,
          share: segment.mass / profile.mass,
        }),
      );
    return (
      goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
    ): IPhysicalAuthoredCenterResult => {
    /*
     * The authored pose's centre of mass and its velocity, world: each segment's
     * centre of mass carried by its sampled authored pose, p + R c, and moving with
     * its sampled linear and angular velocity, v + w x (R c), weighted by the
     * segment's share of the body's mass.
     * Parameter profile: The body's provider profile.
     * Parameter goals: The authored targets sampled this substep, by bone.
     * Returns: The centre, metres, and its velocity, metres per second.
     */
      let center: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      let velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const { bone, centerOfMass, share } of segments) {
        const goal: IAutoMovieSamplePhysicalTarget.IResult = goals[bone]!;
        const arm: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          goal.pose.rotation,
          centerOfMass,
        );
        center = AutoMovieEngineVector3.add(
        center,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(goal.pose.position, arm),
          share,
        ),
      );
        velocity = AutoMovieEngineVector3.add(
        velocity,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            goal.velocity,
            AutoMovieEngineVector3.cross(goal.angularVelocity, arm),
          ),
          share,
        ),
      );
      }
      return { center, velocity };
    };
  }

  /** The authored pose's world centre of mass and its velocity. */
  export interface IAuthoredCenter {
    /** Mass-weighted world centre of mass, metres. */
    center: IAutoMovieVector3;
    /** Mass-weighted world velocity, metres per second. */
    velocity: IAutoMovieVector3;
  }

  /**
   * Switch native ownership at declared subtree boundaries. Activation retains
   * the actual transform and explicitly carries the native kinematic COM and
   * angular velocities. Return uses cubic Hermite corrections in parent-local
   * transforms; SO(3)'s left Jacobian preserves the initial angular derivative.
   * A return starts from the measured native pose and twist. The return-path
   * checks admit the remaining joint error against the handoff envelope.
   * Colliders and cache readers follow these same native placements.
   *
   * @param input The admitted body, native binding, target goals, tick and
   *   rate.
   * @returns The bones whose native ownership changed.
   */
  export function prepareAdvancePhysicalOwnership(
    fixed: Pick<
      IAdvancePhysicalOwnershipInput,
      "body" | "bound" | "nativeRate"
    >,
  ): (
    input: Omit<
      IAdvancePhysicalOwnershipInput,
      "body" | "bound" | "nativeRate"
    >,
  ) => IAdvancePhysicalOwnershipResult {
    const { body, bound, nativeRate } = fixed;
    const dt: number = 1 / nativeRate;
    const kinematic: boolean = body.mode.kind === "kinematic";
    const every: readonly string[] = body.profile.segments.map(
      (segment: IAutoMoviePhysicalSegment): string => segment.bone,
    );
    const at: number = bound.ids.indexOf(body.id);
    const segments: readonly AutoMovieEngineXpbdBody[] = bound.segments[at]!;
    const ordered: readonly number[] = bound.order[at]!;
    const bones: readonly string[] = bound.bones[at]!;
    const links: readonly IAutoMovieEnginePhysicalBinding.ILink[] =
      bound.links[at]!;
    const carriers: readonly number[] = bound.carriers[at]!;
    const returnDuration: number = body.handoffDuration ?? 0.2;
    const joints: readonly (IAdvancePhysicalOwnershipJoint | undefined)[] =
      segments.map((_, segment): IAdvancePhysicalOwnershipJoint | undefined => {
        const joint: IAutoMoviePhysicalJoint | undefined =
          body.profile.joints[carriers[segment]!];
        if (joint === undefined) return undefined;
        const parent: number = links[carriers[segment]!]!.parent;
        return { joint, parent };
      });
    return (
      input: Omit<
        IAdvancePhysicalOwnershipInput,
        "body" | "bound" | "nativeRate"
      >,
    ): IAdvancePhysicalOwnershipResult => {
      const t: number = input.tick / nativeRate;
      const previousTime: number = (input.tick - 1) / nativeRate;
      const membership: ReadonlySet<string> = new Set(
        kinematic ? [] : (input.target.dynamicSegments ?? every),
      );
      const selected: string[] = [...membership];
      const chosen: readonly boolean[] = bones.map((bone): boolean =>
        membership.has(bone),
      );
      const goals: Record<string, IAutoMovieSamplePhysicalTarget.IResult> = {
        ...input.goals,
      };
      const transitions: (IAutoMoviePhysicalHandoff | undefined)[] = [
        ...(bound.handoffs[at] ?? segments.map((): undefined => undefined)),
      ];
      const ownership: typeof bound.ownership = [];
      const previous: string[] = bound.dynamic[at]!;
      if (
      selected.length === previous.length &&
      previous.every((bone: string): boolean => membership.has(bone)) &&
      !hasPhysicalHandoff(transitions)
    ) {
        for (const segment of ordered) if (!chosen[segment]) author(segment);
        return { selected, goals, transitions, ownership };
      }
    // Every segment's solved state as this pass found it, by segment.
      const actual: IAutoMovieSamplePhysicalTarget.IResult[] = segments.map(
      (rigid: AutoMovieEngineXpbdBody): IAutoMovieSamplePhysicalTarget.IResult => {
        const position = rigid.translation();
        return {
          pose: { position, rotation: rigid.rotation() },
          velocity: rigid.velocityAtPoint(position),
          angularVelocity: rigid.angvel(),
        };
      },
    );
      const authored: Record<string, IAutoMovieSamplePhysicalTarget.IResult> =
      input.goals;
    /*
     * Extend the current fitted reference back one native tick using its
     * tangent. A new interval or fit can replace the preceding reference.
     */
      function before(bone: string): IAutoMovieSamplePhysicalTarget.IResult {
        const goal: IAutoMovieSamplePhysicalTarget.IResult = authored[bone]!;
        return {
          ...goal,
          pose: {
            position: AutoMovieEngineVector3.subtract(
              goal.pose.position,
              AutoMovieEngineVector3.scale(goal.velocity, dt),
            ),
            rotation: AutoMovieEngineQuaternion.multiply(
              AutoMovieEnginePhysicalRotationVector.exp(
                AutoMovieEngineVector3.scale(goal.angularVelocity, -dt),
              ),
              goal.pose.rotation,
            ),
          },
        };
      }
      for (const segment of ordered) {
        const bone: string = bones[segment]!;
        const rigid: AutoMovieEngineXpbdBody = segments[segment]!;
        if (chosen[segment]) {
          transitions[segment] = undefined;
          if (!rigid.isDynamic()) {
            const velocity: IAutoMovieVector3 = rigid.linvel();
            const angular: IAutoMovieVector3 = rigid.angvel();
            rigid.setDynamic(true);
            rigid.setLinvel(velocity);
            rigid.setAngvel(angular);
            ownership.push({
              body: body.id,
              bone,
              time: previousTime,
              kind: "dynamic",
            });
          }
          continue;
        }
        const carrier: IAdvancePhysicalOwnershipJoint | undefined =
        joints[segment];
        const joint: IAutoMoviePhysicalJoint | undefined = carrier?.joint;
        const parent: string | undefined = joint?.parent;
        if (rigid.isDynamic()) {
          const solved: IAutoMovieSamplePhysicalTarget.IResult = relative(
            actual[segment]!,
            parent ? actual[carrier!.parent]! : undefined,
          );

          const intended: IAutoMovieSamplePhysicalTarget.IResult = relative(
            before(bone),
            parent ? before(parent) : undefined,
          );
          const difference: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEngineQuaternion.multiply(
            solved.pose.rotation,
            AutoMovieEngineQuaternion.inverse(intended.pose.rotation),
          );
          const rotation: IAutoMovieVector3 =
          AutoMovieEnginePhysicalRotationVector.log(difference);
          const position: IAutoMovieVector3 = joint
            ? AutoMovieEngineVector3.subtract(
                solved.pose.position,
                AutoMovieEngineVector3.subtract(
                  joint.parentFrame.position,
                  AutoMovieEngineQuaternion.rotateVector(
                    solved.pose.rotation,
                    joint.childFrame.position,
                  ),
                ),
              )
            : AutoMovieEngineVector3.subtract(
                solved.pose.position,
                intended.pose.position,
              );
          const velocity: IAutoMovieVector3 = joint
            ? AutoMovieEngineVector3.add(
                solved.velocity,
                AutoMovieEngineVector3.cross(
                  solved.angularVelocity,
                  AutoMovieEngineQuaternion.rotateVector(
                    solved.pose.rotation,
                    joint.childFrame.position,
                  ),
                ),
              )
            : AutoMovieEngineVector3.subtract(
                solved.velocity,
                intended.velocity,
              );
          transitions[segment] = {
          tick: input.tick - 1,
          duration: returnDuration,
          position,
          velocity,
          rotation,
          angularVelocity: AutoMovieEnginePhysicalRotationVector.derivative(
            rotation,
            AutoMovieEngineVector3.subtract(
              solved.angularVelocity,
              AutoMovieEngineQuaternion.rotateVector(
                difference,
                intended.angularVelocity,
              ),
            ),
          ),
        };
          rigid.setDynamic(false);
          ownership.push({
            body: body.id,
            bone,
            time: previousTime,
            kind: "return",
          });
        }
        if (transitions[segment]?.completed) transitions[segment] = undefined;
        const transition: IAutoMoviePhysicalHandoff | undefined =
        transitions[segment];
        if (transition) {
          const ratio: number = Math.min(
          1,
          Math.max(
            0,
            (input.tick - transition.tick) /
              (transition.duration * nativeRate),
          ),
        );
          const position: number = 2 * ratio ** 3 - 3 * ratio ** 2 + 1;
          const velocity: number =
          (ratio ** 3 - 2 * ratio ** 2 + ratio) * transition.duration;
          const goal: IAutoMovieSamplePhysicalTarget.IResult = relative(
            authored[bone]!,
            parent ? authored[parent]! : undefined,
          );
          const parentPose: IAutoMovieRigidTransform | undefined = parent
            ? goals[parent]!.pose
            : undefined;
          const vector: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(transition.rotation, position),
            AutoMovieEngineVector3.scale(transition.angularVelocity, velocity),
          );
          const offset: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEnginePhysicalRotationVector.exp(vector);
          const rotation: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEngineQuaternion.multiply(offset, goal.pose.rotation);
          const first: number =
          (6 * ratio ** 2 - 6 * ratio) / transition.duration;
          const second: number = 3 * ratio ** 2 - 4 * ratio + 1;
          const localAngular: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          AutoMovieEnginePhysicalRotationVector.velocity(
            vector,
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(transition.rotation, first),
              AutoMovieEngineVector3.scale(transition.angularVelocity, second),
            ),
          ),
          AutoMovieEngineQuaternion.rotateVector(offset, goal.angularVelocity),
        );
          const local: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            joint
              ? AutoMovieEngineVector3.subtract(
                  joint.parentFrame.position,
                  AutoMovieEngineQuaternion.rotateVector(
                    rotation,
                    joint.childFrame.position,
                  ),
                )
              : goal.pose.position,
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(transition.position, position),
              AutoMovieEngineVector3.scale(transition.velocity, velocity),
            ),
          );
          const localVelocity: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            joint
              ? AutoMovieEngineVector3.scale(
                  AutoMovieEngineVector3.cross(
                    localAngular,
                    AutoMovieEngineQuaternion.rotateVector(
                      rotation,
                      joint.childFrame.position,
                    ),
                  ),
                  -1,
                )
              : goal.velocity,
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(transition.position, first),
              AutoMovieEngineVector3.scale(transition.velocity, second),
            ),
          );
          const pose: IAutoMovieRigidTransform = parentPose
            ? {
                position: AutoMovieEngineVector3.add(
                  parentPose.position,
                  AutoMovieEngineQuaternion.rotateVector(
                    parentPose.rotation,
                    local,
                  ),
                ),
                rotation: AutoMovieEngineQuaternion.multiply(
                  parentPose.rotation,
                  rotation,
                ),
              }
            : { position: local, rotation };
          const worldVelocity: IAutoMovieVector3 = parent
            ? AutoMovieEngineVector3.add(
                goals[parent]!.velocity,
                AutoMovieEngineVector3.add(
                  AutoMovieEngineVector3.cross(
                    goals[parent]!.angularVelocity,
                    AutoMovieEngineQuaternion.rotateVector(
                      parentPose!.rotation,
                      local,
                    ),
                  ),
                  AutoMovieEngineQuaternion.rotateVector(
                    parentPose!.rotation,
                    localVelocity,
                  ),
                ),
              )
            : localVelocity;
          goals[bone] = {
          ...goals[bone]!,
          pose,
          velocity: worldVelocity,
          angularVelocity: parent
            ? AutoMovieEngineVector3.add(
                goals[parent]!.angularVelocity,
                AutoMovieEngineQuaternion.rotateVector(
                  parentPose!.rotation,
                  localAngular,
                ),
              )
            : localAngular,
        };
          if (ratio === 1) {
            transitions[segment] = { ...transition, completed: true };
            ownership.push({
              body: body.id,
              bone,
              time: t,
              kind: "authored",
            });
          }
        } else {
          author(segment);
          continue;
        }
        write(segment);
      }
      return { selected, goals, transitions, ownership };

      function author(segment: number): void {
        const bone: string = bones[segment]!;
        const goal: IAutoMovieSamplePhysicalTarget.IResult = goals[bone]!;
        const joint: IAutoMoviePhysicalJoint | undefined =
        joints[segment]?.joint;
        if (joint) {
          const parent: IAutoMovieSamplePhysicalTarget.IResult =
          goals[joint.parent]!;
          const proximal: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(
            parent.pose.rotation,
            joint.parentFrame.position,
          );
          const distal: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(
            goal.pose.rotation,
            joint.childFrame.position,
          );
          goals[bone] = {
          ...goal,
          pose: {
            ...goal.pose,
            position: AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.add(parent.pose.position, proximal),
              distal,
            ),
          },
          velocity: AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.add(
              parent.velocity,
              AutoMovieEngineVector3.cross(parent.angularVelocity, proximal),
            ),
            AutoMovieEngineVector3.cross(goal.angularVelocity, distal),
          ),
        };
        }
        write(segment);
      }

      function write(segment: number): void {
        const goal: IAutoMovieSamplePhysicalTarget.IResult =
        goals[bones[segment]!]!;
        const rigid: AutoMovieEngineXpbdBody = segments[segment]!;
        rigid.setNextKinematicTranslation(goal.pose.position);
        rigid.setNextKinematicRotation(goal.pose.rotation);
      }
    };
  }

  /** The ownership after a pass, with what the caller keeps in the binding. */
  export interface IAdvancePhysicalOwnershipResult {
    /** The dynamic segments' bones, the binding's `dynamic`. */
    selected: string[];

    /** The goals as the pass wrote them. */
    goals: Record<string, IAutoMovieSamplePhysicalTarget.IResult>;

    /** Each segment's transition, the binding's `handoffs`. */
    transitions: (IAutoMoviePhysicalHandoff | undefined)[];

    /** The events the caller adds to the binding's `ownership`. */
    ownership: IAutoMovieEnginePhysicalBinding["ownership"];
  }

  /**
   * Map a Cartesian actuator demand through virtual work, tau=J^T wrench (Pratt
   * et al., ICRA 1997). A point-force column is axis cross lever; reverse
   * traversal controls a proximal body relative to the support. Accumulate in
   * each actual parent joint frame. Existing implicit joint motors apply these
   * demands within their torque caps.
   *
   * @param input The admitted chain, force, moment and existing torque demands.
   */
  export function prepareAccumulatePhysicalMotorTorques(
    fixed: Pick<
      IAccumulatePhysicalMotorTorquesInput,
      "profile" | "chain" | "carrier"
    >,
  ): (
    input: Omit<
      IAccumulatePhysicalMotorTorquesInput,
      "profile" | "chain" | "carrier"
    >,
  ) => (IAutoMovieVector3 | undefined)[] {
    const ancestors: string[] = [];
    let carrier: string | undefined = fixed.carrier;
    while (carrier) {
      ancestors.push(carrier);
      carrier = fixed.profile.joints.find(
        (joint: IAutoMoviePhysicalJoint): boolean => joint.child === carrier,
      )?.parent;
    }
    const links: readonly IAccumulatePhysicalMotorTorquesLink[] =
      fixed.chain.flatMap((bone): IAccumulatePhysicalMotorTorquesLink[] => {
        if (!ancestors.includes(bone)) return [];
        const index: number = fixed.profile.joints.findIndex(
          (candidate: IAutoMoviePhysicalJoint): boolean =>
            candidate.child === bone,
        );
        if (index < 0) return [];
        const joint: IAutoMoviePhysicalJoint = fixed.profile.joints[index]!;
        return [
          {
            index,
            joint,
            parent: physicalSegmentIndex(fixed.profile, joint.parent),
          },
        ];
      });
    return (
      input: Omit<
        IAccumulatePhysicalMotorTorquesInput,
        "profile" | "chain" | "carrier"
      >,
    ): (IAutoMovieVector3 | undefined)[] => {
      const torques: (IAutoMovieVector3 | undefined)[] = [...input.torques];
      for (const { index, joint, parent: at } of links) {
        const parent: AutoMovieEngineXpbdBody = input.segments[at]!;
        const rotation: IAutoMovieQuaternion = parent.rotation();
        const frame: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
          rotation,
          joint.parentFrame.rotation,
        );
        const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          parent.translation(),
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            joint.parentFrame.position,
          ),
        );
        const moment: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.cross(
            AutoMovieEngineVector3.subtract(input.point, pivot),
            input.force,
          ),
          input.torque,
        );
        const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(frame),
          AutoMovieEngineVector3.scale(moment, input.reverse ? -1 : 1),
        );
        torques[index] = AutoMovieEngineVector3.add(
        torques[index] ?? { x: 0, y: 0, z: 0 },
        local,
      );
      }
      return torques;
    };
  }

  /**
   * Apply one joint's bounded quaternion PD command to its implicit velocity
   * motors, each with its axis's declared torque bound in both directions.
   *
   * @param input The world, joint, measured and target state, and gains.
   * @returns The configured motor's angular result.
   */
  export function prepareConfigurePhysicalJointMotor(
    fixed: Pick<IConfigurePhysicalJointMotorInput, "world" | "joint">,
  ): (
    input: Omit<IConfigurePhysicalJointMotorInput, "world" | "joint">,
  ) => IConfigurePhysicalJointMotorResult {
    const command = preparePhysicalJointMotorTerms(
      { joint: fixed.joint, timestep: fixed.world.timestep },
      true,
    );
    const axes: readonly IConfigurePhysicalJointMotorAxis[] =
      fixed.joint.axes.map(
        (axis): IConfigurePhysicalJointMotorAxis => ({
          forward: axis.maximumTorque,
          reverse: axis.reverseTorque ?? axis.maximumTorque,
        }),
      );
    return (
      input: Omit<IConfigurePhysicalJointMotorInput, "world" | "joint">,
    ): IConfigurePhysicalJointMotorResult => {
    // The posture alone: the same PD without its feed-forward torque, which a
    // support cascade's posture rows track as motion (`solveXpbdSupportCascade`).
      const { commanded, posture } = command(input);
      const motors: IConfigurePhysicalJointMotorResult["motors"] = [];
      for (const [index, axis] of commanded.axes.entries()) {
        const declared: IConfigurePhysicalJointMotorAxis = axes[index]!;
      // A driven motor keeps both directions' bounds, so a solve that turns
      // its impulse against the PD's own demand, as the support cascade may,
      // still meets that direction's own strength; an undriven one has none.
        const active: boolean = axis.maximumTorque > 0;
        const forward: number = active ? declared.forward : 0;
        const reverse: number = active ? declared.reverse : 0;
        const target: number = posture?.[axis.axis] ?? axis.speed;
        motors.push({
          speed: axis.speed,
          damping: axis.damping,
          maximumTorque: forward,
          ...(reverse !== forward ? { reverseTorque: reverse } : {}),
          ...(target !== axis.speed ? { target } : {}),
        });
      }
      return {
        error: commanded.error,
        saturated: commanded.saturated,
        motors,
      };
    };
  }

  /** The command's report and the motors its caller sets on the native joint. */
  export interface IConfigurePhysicalJointMotorResult
    extends IAutoMovieConfigurePhysicalJointMotor.IResult {
    /** Each declared axis's motor, in the joint's axis order. */
    motors: AutoMovieEngineXpbdJoint["motors"][number][];
  }

  /**
   * Fit the body's coherent balance posture for the current native interval.
   *
   * @param input The admitted body, support state, goals and interval context.
   * @returns The balance posture targets and interval result.
   */
  export function prepareTrackPhysicalBalanceTargets(
    fixed: Pick<
      AutoMovieEnginePhysicsTrackingTypes.IBalanceTargetsInput,
      "body" | "bound" | "settings" | "root"
    >,
  ): (
    input: Omit<
      AutoMovieEnginePhysicsTrackingTypes.IBalanceTargetsInput,
      "body" | "bound" | "settings" | "root" | "goals"
    >,
  ) => ITrackPhysicalBalanceTargetsResult {
    /*
     * Balance owns a coherent support posture independently of optional Cartesian
     * endpoint actuators. Fitted interval poses and twists travel together; actual
     * stationary stance takes priority over an incompatible authored-root posture.
     */
    const { body, bound, settings, root: anchor }: typeof fixed = fixed;
    const { rate } = settings;
    const policy: NonNullable<
      IAutoMoviePhysicalSimulationInput.IBody["balance"]
    > = body.balance!;
    const at: number = bound.ids.indexOf(body.id);
    const posture: readonly string[] = bound.posture[at]!;
    const bones: readonly string[] = bound.bones[at]!;
    const carriers: readonly number[] = bound.carriers[at]!;
    const order: readonly number[] = bound.order[at]!.slice(1);
    const segments: readonly AutoMovieEngineXpbdBody[] = bound.segments[at]!;
    const base: AutoMovieEngineXpbdBody = segments[bound.order[at]![0]!]!;
    // A fresh fit restarts from the authored posture; a warm fit continues
    // the completed reference. The fit's own contract chooses between them.
    const nativeRate: number = rate * settings.substeps!;
    const tolerance: number = policy.targetTolerance ?? 0.001;
    const iterations: number = policy.iterations ?? 24;
    const maximumRootDrop: number = policy.maximumRootDrop ?? 0.15;
    const orderedJoints: IAutoMoviePhysicalJoint[] = order.map(
      (segment: number): IAutoMoviePhysicalJoint =>
        body.profile.joints[carriers[segment]!]!,
    );
    const descendants: (readonly string[])[] = order.map(
      (segment: number): readonly string[] => bound.descendants[at]![segment]!,
    );
    const postureJoints: IAutoMoviePhysicalJoint[] = posture
      .map(
        (bone: string): IAutoMoviePhysicalJoint | undefined =>
          body.profile.joints[carriers[bones.indexOf(bone)] ?? -1],
      )
      .flatMap(
        (
          joint: IAutoMoviePhysicalJoint | undefined,
        ): IAutoMoviePhysicalJoint[] => (joint === undefined ? [] : [joint]),
      );
    const limbs: readonly ITrackPhysicalBalanceTargetsLimb[] =
      policy.pattern.limbs.map((limb): ITrackPhysicalBalanceTargetsLimb => {
        // The limb's whole subtree from its first joint, parent before child.
        const proximal = bones.indexOf(limb.chain[0]!);
        const subtree = bound.descendants[at]![proximal] ?? [];
        const chain = orderedJoints.filter((joint) => subtree.includes(joint.child));
        return {
          limb,
          first: body.profile.joints.find(
            (joint: IAutoMoviePhysicalJoint): boolean =>
              joint.child === limb.chain[0],
          ),
          chain,
          compute: AutoMovieEnginePhysicalSwingReference.prepareCompute(chain),
          pose: AutoMovieEnginePhysicalSwingReference.preparePose({
            profile: body.profile,
            chain: limb.chain,
            ...(limb.localPoint ? { localPoint: limb.localPoint } : {}),
            iterations,
            tolerance,
          }),
          rigids: chain.length
            ? [chain[0]!.parent, ...chain.map((j) => j.child)].map((bone) => ({
                bone,
                rigid: segments[bones.indexOf(bone)]!,
              }))
            : [],
        };
      });
    const rebase: ReturnType<
      typeof AutoMovieEnginePhysics.prepareRebasePhysicalTargets
    > = AutoMovieEnginePhysics.prepareRebasePhysicalTargets(anchor.bone);
    const supportGoals: ReturnType<
      typeof AutoMovieEnginePhysicalRecoverySupportGoals.prepareCompute
    > = AutoMovieEnginePhysicalRecoverySupportGoals.prepareCompute(
      body,
      policy.pattern,
    );
    const referenceOf: ReturnType<
      typeof AutoMovieEnginePhysicalBalance.prepareReference
    > = AutoMovieEnginePhysicalBalance.prepareReference({ body, rate });
    const planOf: ReturnType<
      typeof AutoMovieEnginePhysicalBalance.preparePlanTargets
    > = AutoMovieEnginePhysicalBalance.preparePlanTargets({
      profile: body.profile,
      pattern: policy.pattern,
      root: anchor.bone,
      floor: settings.floor,
      maximumRootDrop,
      iterations,
      tolerance,
    });
    const choose: ReturnType<
      typeof AutoMovieEnginePhysicalSupportFit.prepareChoose
    > = AutoMovieEnginePhysicalSupportFit.prepareChoose({
      tolerance,
      joints: postureJoints,
    });
    return (
      input: Omit<
        AutoMovieEnginePhysicsTrackingTypes.IBalanceTargetsInput,
        "body" | "bound" | "settings" | "root" | "goals"
      >,
    ): ITrackPhysicalBalanceTargetsResult => {
      const t: number = input.seconds;
      const frameTime: number = input.step / rate;
      let fittedInterval = bound.planned[at];
      let planned = fittedInterval?.plan;
      const revision: number = input.state.revision ?? 0;
      if (planned?.step !== input.step || planned.revision !== revision) {
        const previous: typeof planned = planned;
        const targets: Record<string, IAutoMovieRigidTransform> = {
          ...input.target.segments,
        };
        if (input.state.rootOffset)
        for (const [bone, pose] of Object.entries(targets))
          targets[bone] = {
            ...pose,
            position: AutoMovieEngineVector3.add(
              pose.position,
              input.state.rootOffset,
            ),
          };
        const endpoints: Record<string, IAutoMovieVector3> =
        supportGoals(input.target, input.state, frameTime, input.path);
        const root: ITrackPhysicalBalanceTargetsRoot = {
          bone: anchor.bone,
          pose: { position: base.translation(), rotation: base.rotation() },
        };
        const reference: IAutoMoviePhysicalBalanceReference.IResult =
        referenceOf(
          {
            target: input.target,
            previous,
            step: input.step,
            start: (Math.round(t * nativeRate) - 1) / nativeRate,
          },
          fittedInterval?.sample,
        );
        const planted: string[] = input.planted.filter(
        (bone: string): boolean =>
          !input.target.unavailableSupports?.includes(bone),
      );
        function fit(
        seed?: Record<string, IAutoMovieRigidTransform>,
      ): IAutoMoviePlanPhysicalSupportTargets.IResult {
          return planOf({
            targets,
            seed,
            goals: endpoints,
            pose: root.pose,
            intent: targets[anchor.bone]!,
            planted,
          });
        }
      // A lifted swing keeps one joint-space reference, continuous through the
      // swing (design-4017-edge, S1): its fit is seeded from the previous one
      // alone, never restarted from the authored pose, whose solution, when
      // neither fit meets the tolerance, can win on residual one frame and
      // lose the next and throw the leg between two branches.
        const swings: IAutoMovieStepPlanner.IStep[] = AutoMovieEnginePhysics.physicalRecoverySwing(
        input.state,
      ).filter(
        (step: IAutoMovieStepPlanner.IStep): boolean =>
          !input.state.seating?.[step.bone],
      );
        const lifting: boolean = swings.length > 0;
        const warm: Record<string, IAutoMovieRigidTransform> | undefined = reference
        ? AutoMovieEnginePhysics.prepareWarmPhysicalSupportTargets({
            joints: orderedJoints,
            descendants,
            selected: posture,
            pattern: policy.pattern,
            planted,
            tolerance,
          })({
            targets,
            before: reference.before,
            previous: reference.completed,
          })
        : undefined;
        const result: IAutoMoviePlanPhysicalSupportTargets.IResult =
        choose({
          candidates: [
            ...(lifting && warm ? [] : [fit()]),
            ...(warm ? [fit(warm)] : []),
          ],
          reference: reference?.completed,
        });
        let chosen: Record<string, IAutoMovieRigidTransform> = result.targets;
      // Each lifted swing's chain is fitted to its foot's full pose, the path's
      // endpoint and the planned level attitude, from the previous reference
      // (`AutoMovieEnginePhysicalSwingReference.pose`), a diagonal pair's both alike.
        const swung: readonly (ITrackPhysicalBalanceTargetsLimb | undefined)[] =
        swings.map((step) =>
          limbs.find(({ limb }): boolean => limb.bone === step.bone),
        );
        for (const entry of warm ? limbs : []) {
          const { limb: liftedLimb, first: liftedJoint } = entry;
          if (
          swung.includes(entry) &&
          liftedJoint &&
          warm &&
          chosen[liftedJoint.parent] &&
          endpoints[liftedLimb.bone] &&
          targets[liftedLimb.bone]
        )
          chosen = {
            ...chosen,
            ...entry.pose({
              base: chosen[liftedJoint.parent]!,
              seed: warm,
              authored: targets,
              goal: endpoints[liftedLimb.bone]!,
              rotation: targets[liftedLimb.bone]!.rotation,
            }).targets,
          };
        }
      // A lifted swing's chain starts its references where its joints stand at
      // lift-off and is drawn toward the fit over the fade
      // (`AutoMovieEnginePhysicalSwingReference`), so its joints' references do not jump; a
      // diagonal pair's chains each alike.
        let fitted: Record<string, IAutoMovieRigidTransform> = chosen;
        const fading: ITrackPhysicalBalanceTargetsFadingItem[] = [];
        for (const [index, swing] of swings.entries()) {
          const entry: ITrackPhysicalBalanceTargetsLimb | undefined =
          swung[index];
          const chain: IAutoMoviePhysicalJoint[] = entry?.chain ?? [];
          const ratio: number =
          chain.length > 0
            ? (frameTime - swing.start) /
              AutoMovieEnginePhysicalStanceBalance.FADE
            : 1;
          if (ratio >= 1 || !chosen[chain[0]!.parent]) continue;
          const actual: Record<string, IAutoMovieRigidTransform> =
          Object.create(null);
          for (const { bone, rigid } of entry!.rigids)
          actual[bone] = {
            position: rigid.translation(),
            rotation: rigid.rotation(),
          };
          fitted = {
          ...fitted,
          ...Object.fromEntries(
            entry!.compute({
              base: chosen[chain[0]!.parent]!,
              actual,
              fit: chosen,
              share: ratio,
            }).map(
              (
                pose: IAutoMovieRigidTransform,
                place: number,
              ): [string, IAutoMovieRigidTransform] => [chain[place]!.child, pose],
            ),
          ),
        };
          fading.push({ swing, chain, actual, compute: entry!.compute });
        }
        const interval: IAutoMoviePhysicalTargetInterval.IPlan = AutoMovieEnginePhysicalTargetInterval.plan(
          {
            step: input.step,
            revision,
            time: t,
            rate,
            nativeRate,
            previous,
            initial: rebase(body.targets[input.step - 1]!.segments, root.pose),
            targets: fitted,
          },
          fittedInterval?.sample,
        );
        let from: typeof interval.from = interval.from;
        for (const { swing, chain, actual, compute } of fading)
        if (
          Math.abs(t - swing.start) < 0.5 / nativeRate &&
          from[chain[0]!.parent]
        )
          from = {
            ...from,
            ...Object.fromEntries(
              compute({
                base: from[chain[0]!.parent]!,
                actual,
                fit: actual,
                share: 0,
              }).map(
                (
                  pose: IAutoMovieRigidTransform,
                  place: number,
                ): [string, IAutoMovieRigidTransform] => [
                  chain[place]!.child,
                  pose,
                ],
              ),
            ),
          };
        planned = {
        ...interval,
        from,
        rootDrop: result.rootDrop,
        residuals: result.residuals,
        fromRootDrop:
          previous?.step === input.step
            ? previous.fromRootDrop +
              (previous.rootDrop - previous.fromRootDrop) *
                fittedInterval!.fraction(interval.start)
            : previous?.step === input.step - 1
              ? previous.rootDrop
              : 0,
      };
        fittedInterval = AutoMovieEnginePhysicalTargetInterval.prepare(planned, rate);
      }
      const ratio: number = fittedInterval!.fraction(t);
      const from: number = planned.fromRootDrop;
      return {
      planned: fittedInterval!,
      goals: fittedInterval!.sample(t),
      rootDrop: from + (planned.rootDrop - from) * ratio,
      rootDropVelocity:
        (planned.rootDrop - from) / (frameTime - planned.start),
    };
    };
  }

  /** The balance's plan, its goals and the root's drop at one moment. */
  export interface ITrackPhysicalBalanceTargetsResult
    extends IAutoMovieTrackPhysicalBalanceTargets.IResult {
    /** The plan in force, which the caller keeps in the binding. */
    planned: AutoMovieEnginePhysicalTargetInterval.IPrepared<IAutoMovieEnginePhysicalBinding.IPlannedRecovery>;

    /** The goals the caller lays over the authored ones. */
    goals: ReturnType<
      ReturnType<typeof AutoMovieEnginePhysicalTargetInterval.prepareSample>
    >;
  }

  /**
   * Resolve contact relationships into motor targets for the current interval.
   * Only motor goals change; a target in an admitted coupled group takes its
   * plan from one group fit, which `peers` lets read the other members.
   *
   * @param input The admitted simulation.
   * @param body The body.
   * @param target The body's current declared target.
   * @param bound The native wrappers and cached interval plans.
   * @param step The enclosing interval.
   * @param goals The sampled motor references by bone, updated in place.
   * @param seconds The native tick time, seconds.
   * @param revision The recovery-state revision; 0 when absent.
   * @param scene The interval's cached scene, if read already.
   * @param state The body's recovery state, if it balances.
   * @param peers The contact group's other members, if coupled.
   * @returns The updated scene when one is available.
   */
  export function prepareTrackPhysicalContactTargets(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    prepared: IPhysicalContactTrackingBody,
    bound: IAutoMovieEnginePhysicalBinding,
    readScene: ReturnType<typeof prepareReadPhysicalScene>,
    trackCoupled: ReturnType<typeof prepareTrackPhysicalCoupledTargets> | undefined,
  ): (
    target: IAutoMoviePhysicalSimulationInput.ITarget,
    step: number,
    t: number,
    revision?: number,
    scene?: Record<string, Record<string, IAutoMovieRigidTransform>>,
    state?: IAutoMoviePhysicalRecoveryState,
    peers?: AutoMovieEnginePhysicsTrackingTypes.IContactTargetsPeers,
  ) => ITrackPhysicalContactTargetsResult {
    const { body, index: at, seed: seedAt, supports } = prepared;
    const { rate } = input;
    const nativeRate: number = rate * input.substeps!;
    const kinematic: boolean = body.mode.kind === "kinematic";
    const plan: ReturnType<
      typeof AutoMovieEnginePhysics.preparePlanPhysicalContactTargets
    > = AutoMovieEnginePhysics.preparePlanPhysicalContactTargets({
      body: body.id,
      profiles: bound.profiles,
      selfAvoidance: body.selfAvoidance,
      geometry: bound.geometry!,
      floor: input.floor - input.contactTolerance!,
    });
    return (
      target: IAutoMoviePhysicalSimulationInput.ITarget,
      step: number,
      t: number,
      revision: number = 0,
      scene?: Record<string, Record<string, IAutoMovieRigidTransform>>,
      state?: IAutoMoviePhysicalRecoveryState,
      peers?: AutoMovieEnginePhysicsTrackingTypes.IContactTargetsPeers,
    ): ITrackPhysicalContactTargetsResult => {
      if (
      (!target.bindings?.length &&
        !target.pointBounds?.length &&
        !body.selfAvoidance) ||
      (target.strength === 0 && !kinematic)
    )
      return { scene };
      let fitted = bound.contactTargets[at];
      let read: typeof scene = scene;
      if (fitted?.plan.step !== step || fitted.plan.revision !== revision) {
        const viewed: NonNullable<typeof scene> =
        scene ?? readScene();
        read = viewed;

      // A coupled member's plan is written with every other member's plan.
        if (target.coupledGroup !== undefined) {
          if (peers === undefined)
          throw new Error(
            "Coupled tracking requires every member's receipts and balance state.",
          );
          trackCoupled!(at, {
            target,
            step,
            t,
            revision,
            scene: viewed,
            contacts: peers.contacts,
            recovery: peers.recovery,
          });
          fitted = bound.contactTargets[at]!;
        } else {
          const seed: IPhysicalContactTargetSeed = seedAt(
            target,
            step,
            revision,
            viewed,
          );
          const next = AutoMovieEnginePhysicalTargetInterval.plan({
          step,
          revision,
          time: t,
          rate,
          nativeRate,
          previous: fitted?.plan,
          initial: seed.initial,
          targets: plan({
            targets: seed.targets,
            actual: { ...viewed, [body.id]: seed.actual },
            bindings: target.bindings ?? [],
            pointBounds: target.pointBounds,
            supports: supports(target, step / rate, step, state),
          }).targets,
        }, fitted?.sample);
          fitted = AutoMovieEnginePhysicalTargetInterval.prepare(next, rate);
        }
      }
      return {
        scene: read,
        planned: fitted,
        goals: fitted!.sample(t),
      };
    };
  }

  /** The scene read, with the plan and goals when the body has contacts. */
  export interface ITrackPhysicalContactTargetsResult {
    /** The scene, read when the plan needed it. */
    scene: AutoMovieEnginePhysicsTrackingTypes.IContactTargetsResult;

    /** The plan in force, which the caller keeps in the binding. */
    planned?: AutoMovieEnginePhysicalTargetInterval.IPrepared<IAutoMoviePhysicalTargetInterval.IPlan>;

    /** The goals the caller lays over the authored ones. */
    goals?: ReturnType<
      ReturnType<typeof AutoMovieEnginePhysicalTargetInterval.prepareSample>
    >;
  }

  /**
   * Fit root support endpoint targets that remain disjoint from balance
   * posture.
   *
   * @param input The admitted body, root pose, excluded joints and interval.
   */
  export function prepareTrackPhysicalRootSupportTargets(
    fixed: Pick<
      AutoMovieEnginePhysicsTrackingTypes.IRootSupportTargetsInput,
      "body" | "bound" | "rate" | "nativeRate"
    >,
    root: string,
  ): (
    input: Omit<
      AutoMovieEnginePhysicsTrackingTypes.IRootSupportTargetsInput,
      "body" | "bound" | "rate" | "nativeRate" | "goals"
    >,
  ) => ITrackPhysicalRootSupportTargetsResult | undefined {
    /*
     * Optional endpoint IK owns only chains disjoint from balance posture. Its
     * cached pose/twist endpoints survive native checkpoint continuation together.
     */
    const { body, bound, rate, nativeRate }: typeof fixed = fixed;
    const policy: IAutoMoviePhysicalSimulationInput.IBody["supportTracking"] =
      body.supportTracking;
    if (!policy || (policy.iterations ?? 24) === 0)
      return (): undefined => undefined;
    const at: number = bound.ids.indexOf(body.id);
    const limbs: readonly ITrackPhysicalRootSupportTargetsLimb[] =
      policy.pattern.limbs.map((limb): ITrackPhysicalRootSupportTargetsLimb => ({
        chain: limb.chain,
        bones: limb.chain
          .map((bone: string): number => bound.bones[at]!.indexOf(bone))
          .filter(
            (segment: number): boolean =>
              (bound.carriers[at]![segment] ?? -1) >= 0,
          )
          .flatMap(
            (segment: number): readonly string[] =>
              bound.descendants[at]![segment]!,
          ),
      }));
    const plan: ReturnType<
      typeof AutoMovieEnginePhysics.preparePlanPhysicalRootSupportTargets
    > = AutoMovieEnginePhysics.preparePlanPhysicalRootSupportTargets(
      body,
      root,
    );
    return (
      input: Omit<
        AutoMovieEnginePhysicsTrackingTypes.IRootSupportTargetsInput,
        "body" | "bound" | "rate" | "nativeRate" | "goals"
      >,
    ): ITrackPhysicalRootSupportTargetsResult | undefined => {
      if (
      !input.root.dynamic ||
      !Object.values(input.target.supportStrength ?? {}).some(
        (strength: number): boolean => strength > 0,
      )
    )
      return undefined;
      const prepared: IAutoMovieEnginePhysicalBinding.ISupportCoordinatesEntry =
      bound.supportCoordinates[at]!;
      const selected: readonly string[] =
      input.excluded.length === 0
        ? prepared.all
        : input.excluded === bound.posture[at]
          ? prepared.disjoint
          : limbs
              .filter(
                ({ chain }): boolean =>
                  !chain.some((bone: string): boolean =>
                    input.excluded.includes(bone),
                  ),
              )
              .flatMap(({ bones }): readonly string[] => bones)
              .filter((bone, index, list) => list.indexOf(bone) === index);
      if (!selected.length) return undefined;
      let fitted = bound.supportPlanned[at];
      if (fitted?.plan.step !== input.step || fitted.plan.revision !== input.revision) {
        const balance:
        | IAutoMovieEnginePhysicalBinding.IPlannedRecovery
        | undefined = bound.planned[at]?.plan;
        const targets: Record<string, IAutoMovieRigidTransform> =
        balance?.step === input.step && balance.revision === input.revision
          ? balance.targets
          : input.target.segments;
        const next = AutoMovieEnginePhysicalTargetInterval.plan(
          {
            step: input.step,
            revision: input.revision,
            time: input.seconds,
            rate,
            nativeRate,
            previous: fitted?.plan,
            initial: body.targets[input.step - 1]!.segments,
            targets: plan(
              { targets, excluded: input.excluded },
              input.root.pose,
            ),
          },
          fitted?.sample,
        );
        fitted = AutoMovieEnginePhysicalTargetInterval.prepare(next, rate);
      }
      return {
        planned: fitted!,
        goals: fitted!.sample(input.seconds, selected),
      };
    };
  }

  /** The root-supported limbs' plan and goals at one moment. */
  export interface ITrackPhysicalRootSupportTargetsResult {
    /** The plan in force, which the caller keeps in the binding. */
    planned: AutoMovieEnginePhysicalTargetInterval.IPrepared<IAutoMoviePhysicalTargetInterval.IPlan>;

    /** The goals the caller lays over the authored ones. */
    goals: ReturnType<
      ReturnType<typeof AutoMovieEnginePhysicalTargetInterval.prepareSample>
    >;
  }

  /**
   * Compute the bounded external root force and torque for one integration
   * step.
   *
   * @param input The body's root state, authored goal, gravity and duration.
   * @returns The bounded world force and torque.
   */
  export function preparePhysicalRootExternal(
    fixed: Pick<
      AutoMovieEnginePhysicsTrackingTypes.IRootExternalInput,
      "body" | "settings" | "dt"
    >,
  ): (
    input: Omit<
      AutoMovieEnginePhysicsTrackingTypes.IRootExternalInput,
      "body" | "settings" | "dt"
    >,
  ) => AutoMovieEnginePhysicsTrackingTypes.IRootExternalResult {
    const { body, settings, dt } = fixed;
    const { mass } = body.profile;
    const weight: number =
      body.mode.kind === "exaggerated" ? body.mode.gravity : 1;
    const forceAt: ReturnType<
      typeof AutoMovieEnginePhysicalTracking.prepareForce
    > = AutoMovieEnginePhysicalTracking.prepareForce(dt);
    return (
      input: Omit<
        AutoMovieEnginePhysicsTrackingTypes.IRootExternalInput,
        "body" | "settings" | "dt"
      >,
    ): AutoMovieEnginePhysicsTrackingTypes.IRootExternalResult => {
    /*
     * The root's demand under an external wrench: the servo toward the root's goal
     * (`AutoMovieEnginePhysicalTracking.force`), with the body's weight compensated and
     * the total held within the strength's share of the maximum root force; and the
     * trunk servo's moment with the gravity compensation moment, each axis held
     * within the strength's share of the maximum root torque.
     * Parameter input: The simulation's settings, the simulated body, its root body,
     * the root's goal and intent, the tracking strength, the trunk servo's
     * moment, the gravity compensation moment about the root and the integration
     * duration, seconds.
     * Returns: The force, world newtons, and moment, world N m, to apply.
     */
      const { base, strength } = input;
      const position: IAutoMovieVector3 = base.translation();
      let force: IAutoMovieVector3 = forceAt(
        AutoMovieEngineVector3.subtract(input.rootGoal, position),
        AutoMovieEngineVector3.subtract(
          base.velocityAtPoint(position),
          input.rootIntent.velocity,
        ),
        mass,
        body.rootStiffness * strength,
        body.rootDamping * strength,
        body.maximumRootForce * strength,
      );
      if (body.compensateGravity) {
        force = AutoMovieEngineVector3.subtract(
        force,
        AutoMovieEngineVector3.scale(
          settings.gravity,
          mass * strength * weight,
        ),
      );
        const magnitude: number = AutoMovieEngineVector3.length(force);
        if (magnitude > body.maximumRootForce * strength)
        force = AutoMovieEngineVector3.scale(
          force,
          (body.maximumRootForce * strength) / magnitude,
        );
      }
      if (!body.rootTorque || strength <= 0)
      return { force, torque: { x: 0, y: 0, z: 0 } };
      const torque: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        input.orientation,
        AutoMovieEngineVector3.scale(input.gravity, strength),
      );
      const limit: number = body.rootTorque.maximumTorque * strength;
      return {
        force,
        torque: {
          x: Math.max(-limit, Math.min(limit, torque.x)),
          y: Math.max(-limit, Math.min(limit, torque.y)),
          z: Math.max(-limit, Math.min(limit, torque.z)),
        },
      };
    };
  }

  /**
   * Resolve the support bounds, released contacts and stance carriers for a
   * root task.
   *
   * @param input The support pattern, selected limbs, bodies, seating and load.
   * @returns The populated root-task transition fields.
   */
  export function preparePhysicalRootTransitions(
    fixed: Pick<
      AutoMovieEnginePhysicsTrackingTypes.IRootTransitionsInput,
      "pattern" | "profile" | "segments"
    >,
  ): (
    input: Omit<
      AutoMovieEnginePhysicsTrackingTypes.IRootTransitionsInput,
      "pattern" | "profile" | "segments"
    >,
  ) => AutoMovieEnginePhysicsTrackingTypes.IRootTransitionsResult {
    const limbs: readonly IPhysicalRootTransitionsLimb[] = fixed.pattern.map(
      (limb): IPhysicalRootTransitionsLimb => ({
        bone: limb.bone,
        carriers: (limb.contacts ?? [limb.bone]).flatMap(
          (carrier: string): AutoMovieEngineXpbdBody[] => {
            const rigid: AutoMovieEngineXpbdBody | undefined =
              fixed.segments[physicalSegmentIndex(fixed.profile, carrier)];
            return rigid ? [rigid] : [];
          },
        ),
      }),
    );
    return (
      input: Omit<
        AutoMovieEnginePhysicsTrackingTypes.IRootTransitionsInput,
        "pattern" | "profile" | "segments"
      >,
    ): AutoMovieEnginePhysicsTrackingTypes.IRootTransitionsResult => {
    /*
     * The support transitions a root task carries (`trackPhysicalRoot`): the force
     * bounds of the contacts of the limbs leaving and entering the stance
     * (`AutoMovieEnginePhysicalRootBounds`), on their carriers' bodies; the lifted limbs'
     * contacts released to the contact passes, so their swings move them off the
     * floor; and every stance limb's carriers kept the task's stance whatever
     * their load, so their legs keep their posture rows.
     * Parameter input: The body's support pattern, its segments by bone, the stance
     * limbs, the limbs asked to step that have not lifted, the lifted limbs, the
     * feet's seating shares and the vertical force the stance is asked for,
     * newtons.
     * Returns: The task's bounds, released contacts and stance, each present only
     * when not empty.
     */
      const requested: AutoMovieEnginePhysicalRootBounds.IInputLimb<number>[] =
      input.requested.map((bone) => ({
        bone: limbs.findIndex((limb) => limb.bone === bone),
        seat: input.seating?.[bone],
      }));
      const planted: AutoMovieEnginePhysicalRootBounds.IInputStanceLimb<number>[] =
      input.stance.map(({ bone }) => ({
        bone: limbs.findIndex((limb) => limb.bone === bone),
        seat: input.seating?.[bone],
        requested: input.requested.includes(bone),
      }));
      const bounds: AutoMovieEngineXpbdWorld.IBound[] =
      AutoMovieEnginePhysicalRootBounds.set({
        force: input.force,
        requested,
        stance: planted,
      }).flatMap(({ bone, force }): AutoMovieEngineXpbdWorld.IBound[] => {
        const carriers = limbs[bone]?.carriers;
        return carriers?.length ? [{ bodies: [...carriers], force }] : [];
      });
      const released: AutoMovieEngineXpbdBody[] = input.lifted.flatMap((bone) =>
      limbs.find((limb) => limb.bone === bone)?.carriers ?? [],
    );
      const stance: AutoMovieEngineXpbdBody[] = planted.flatMap(({ bone }) =>
      limbs[bone]?.carriers ?? [],
    );
      return {
      ...(bounds.length > 0 ? { bounds } : {}),
      ...(released.length > 0 ? { released: released.filter(
              (rigid, index): boolean => released.indexOf(rigid) === index,
            ) } : {}),
      ...(stance.length > 0 ? { stance } : {}),
    };
    };
  }

  /** The result of `physicalShapeGjkWitness`. */
  export interface IPhysicalShapeGjkWitnessResult {
    /** Estimated nonnegative distance, metres. */
    distance: number;
    /** The witness point on the second solid. */
    point: IAutoMovieVector3;
  }

  /** The `input` argument of `advancePhysicalOwnership`. */
  export interface IAdvancePhysicalOwnershipInput {
    /** Admitted provider and ownership duration. */
    body: IAutoMoviePhysicalSimulationInput.IBody;
    /** Current causal ownership selection. */
    target: IAutoMoviePhysicalSimulationInput.ITarget;
    /** Native handles and serialized transition state. */
    bound: IAutoMovieEnginePhysicalBinding;
    /** Authored or contact-fitted world goals. */
    goals: Record<
      string,
      IAutoMovieSamplePhysicalTarget.IResult
    >;
    /** Exact next solver tick. */
    tick: number;
    /** Declared integer native ticks per second. */
    nativeRate: number;
  }

  /** The `input` argument of `accumulatePhysicalMotorTorques`. */
  export interface IAccumulatePhysicalMotorTorquesInput {
    /**
     * Admitted articulated geometry.
     */
    profile: IAutoMoviePhysicalProfile;
    /**
     * Current actual native segments.
     */
    segments: readonly AutoMovieEngineXpbdBody[];
    /**
     * Actuator path from proximal to distal.
     */
    chain: readonly string[];
    /**
     * Actual segment carrying the application point, independent of the support
     * endpoint owner.
     */
    carrier: string;
    /**
     * World point controlled by the force.
     */
    point: IAutoMovieVector3;
    /**
     * Bounded Cartesian demand, newtons.
     */
    force: IAutoMovieVector3;
    /**
     * Bounded world moment at that point, N m.
     */
    torque: IAutoMovieVector3;
    /**
     * Control the proximal root relative to a distal support when true.
     */
    reverse: boolean;
    /**
     * Existing joint-frame feed-forward demands to accumulate, in the profile's
     * joint order.
     */
    torques: (IAutoMovieVector3 | undefined)[];
  }

  /** The `input` argument of `configurePhysicalJointMotor`. */
  export interface IConfigurePhysicalJointMotorInput {
    /** The world whose native substep the command integrates over. */
    world: AutoMovieEngineXpbdWorld;
    /** Joint whose declared axes, gains and caps are commanded. */
    joint: IAutoMoviePhysicalJoint;
    /** Current child-relative joint rotation. */
    current: IAutoMovieQuaternion;
    /** Target child-relative joint rotation. */
    target: IAutoMovieQuaternion;
    /** Current relative angular velocity in the joint frame, rad/s. */
    velocity: IAutoMovieVector3;
    /** Target relative angular velocity in the joint frame, rad/s. */
    targetVelocity: IAutoMovieVector3;
    /** Tracking fraction in [0, 1]. */
    strength: number;
    /**
     * Optional joint-frame torque feed-forward, N m, scaled by strength. When
     * given, each motor's target speed is the posture's alone, without it.
     */
    feedForward?: IAutoMovieVector3;
    /**
     * Fraction of the declared stiffness kept, in [0, 1]; absent keeps all of
     * it.
     */
    stiffnessScale?: number;
    /**
     * Fraction of the declared active damping kept, in (0, 1]; absent keeps all
     * of it.
     */
    dampingScale?: number;
  }

  function preparePhysicalShapeContactFeatureAtBand(
    shape: IAutoMoviePhysicalShape,
  ): (
    pose: IAutoMovieRigidTransform,
    direction: IAutoMovieVector3,
    band: number,
  ) => IAutoMovieVector3[] {
    // The core's points in the shape's frame; a sphere's is its centre.
    let locals: readonly IAutoMovieVector3[] | undefined;
    let radius: number = 0;
    if (shape.kind === "sphere") radius = shape.radius;
    else if (shape.kind === "capsule") {
      locals = [
        { x: 0, y: shape.halfLength, z: 0 },
        { x: 0, y: -shape.halfLength, z: 0 },
      ];
      radius = shape.radius;
    } else if (shape.kind === "box") {
      const { halfExtents } = shape;
      locals = [-1, 1].flatMap((x) =>
        [-1, 1].flatMap((y) =>
          [-1, 1].map(
            (z): IAutoMovieVector3 => ({
              x: x * halfExtents.x,
              y: y * halfExtents.y,
              z: z * halfExtents.z,
            }),
          ),
        ),
      );
    } else if (shape.kind === "hull") locals = shape.points;
    else {
      shape satisfies never;
      throw new Error("Unknown physical shape kind");
    }
    const { transform } = shape;
    const swept: number = radius;
    const points: readonly IAutoMovieVector3[] | undefined = locals;
    return (
      pose: IAutoMovieRigidTransform,
      direction: IAutoMovieVector3,
      band: number,
    ): IAutoMovieVector3[] => {
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        pose.rotation,
        transform.rotation,
      );
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        pose.position,
        AutoMovieEngineQuaternion.rotateVector(
          pose.rotation,
          transform.position,
        ),
      );
      const core: IAutoMovieVector3[] =
        points === undefined
          ? [centre]
          : points.map((local: IAutoMovieVector3): IAutoMovieVector3 =>
              AutoMovieEngineVector3.add(
                centre,
                AutoMovieEngineQuaternion.rotateVector(rotation, local),
              ),
            );
      const levels: number[] = core.map((point): number =>
        AutoMovieEngineVector3.dot(point, direction),
      );
      const reach: number = Math.max(...levels);
      const widened: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        direction,
        swept,
      );
      return core
        .filter(
          (_point: IAutoMovieVector3, index: number): boolean =>
            levels[index]! >= reach - band,
        )
        .map(
          (p: IAutoMovieVector3): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(p, widened),
        );
    };
  }

  /* Private contacts can share prepared wire vertices and support frames. */
  function prepareContactShape(
    source: IAutoMoviePhysicalShape,
    owned: boolean,
  ): IShapeContact {
    const shape: IAutoMoviePhysicalShape =
      source.kind === "hull" && source.hull === undefined
        ? { ...source, hull: physicalShapeHull(source) }
        : source;
    const core: IAutoMoviePhysicalShape = cored(shape);
    const wireTransform: IAutoMovieRigidTransform = shape.transform;
    const frame: ReturnType<typeof preparePhysicalShapeFrame> =
      preparePhysicalShapeFrame({
        transform: wireTransform,
      });
    const wires: AutoMovieEnginePhysicsPairDistanceTypes.IWires =
      physicalShapePairDistanceWires(shape);
    const bounds: IShapeContact["bounds"] = preparePhysicalShapeBounds(shape);
    const nearestAt: ShapeNearestAt =
      preparePhysicalShapeNearestQuery(shape);
    const corners: readonly IAutoMovieVector3[] | undefined =
      owned && shape.kind === "box" ? readContactBoxCorners(wires) : undefined;
    const contactRadius: number = radius(shape);
    const supportTransform: IAutoMovieRigidTransform = core.transform;
    return {
      frame,
      wires,
      ...(corners === undefined ? {} : { [CONTACT_BOX_CORNERS]: corners }),
      ...(owned && wireTransform === supportTransform
        ? { [CONTACT_SUPPORT_FRAME]: true }
        : {}),
      bounds,
      nearest: Object.assign(
        (
          pose: IAutoMovieRigidTransform,
          a: IAutoMovieVector3,
          b: IAutoMovieVector3,
        ): IAutoMoviePhysicalShapeNearest.IResult => nearestAt(pose)(a, b),
        { [SHAPE_NEAREST_AT]: nearestAt },
      ),
      radius: contactRadius,
      place: preparePlaceShapeSupport({ transform: supportTransform }),
      support: prepareReadShapeSupport(core),
      round: round(shape) ? prepareRoundContact(shape, frame) : null,
    };
  }

  interface IBindPhysicalKinematicFrameBody {
    body: IAutoMoviePhysicalSimulationInput.IBody;
    supports: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalContactSupportGoals
    >;
    plan: ReturnType<
      typeof AutoMovieEnginePhysics.preparePlanPhysicalContactTargets
    >;
    contacts: readonly (readonly IBindPhysicalKinematicFrameContact[])[];
  }

  interface IBindPhysicalKinematicFrameContact {
    source: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">;
    target: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">;
    contact: ReturnType<typeof preparePhysicalGeometryContact>;
  }
  /** One admitted coupled group's fit of one frame. */
  type IBindPhysicalKinematicFrameFit = ReturnType<
    ReturnType<typeof prepareFitPhysicalCoupledTargetGroup>
  >;

  interface IBindPhysicalKinematicFrameGroup {
    group: IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup;
    refused: boolean;
    fit: ReturnType<typeof prepareFitPhysicalCoupledTargetGroup> | undefined;
    members: readonly IBindPhysicalKinematicFrameBody[];
  }

  interface IMeasurePhysicalJointLimitsAxis {
    axis: "x" | "y" | "z";
    at: number;
    read: (v: IAutoMovieVector3) => number;
    range:
      | IAutoMovieMotionGeometry["joints"][number]["axes"][number]
      | undefined;
  }

  interface IPhysicalGravityTorquesJoint {
    index: number;
    link: IAutoMovieEnginePhysicalBinding.ILink;
    parentFrame: IAutoMovieRigidTransform;
    childFrame: IAutoMovieRigidTransform;
  }

  function preparePhysicalJointMotorTerms(
    prepared: Pick<IAutoMoviePhysicalJointMotorCommand.IInput, "joint" | "timestep">,
    includePosture: boolean,
  ): (
    input: Omit<IAutoMoviePhysicalJointMotorCommand.IInput, "joint" | "timestep">,
  ) => IPhysicalJointMotorTerms {
    const { joint, timestep } = prepared;
    const axes: readonly IPhysicalJointMotorCommandAxis[] = joint.axes.map(
      (axis): IPhysicalJointMotorCommandAxis => ({
        axis,
        read: prepareComponent(axis.axis),
        passive: axis.passiveDamping ?? 0,
        reverse: axis.reverseTorque ?? axis.maximumTorque,
      }),
    );
    const atX: number = joint.axes.findIndex((axis) => axis.axis === "x");
    const atY: number = joint.axes.findIndex((axis) => axis.axis === "y");
    const atZ: number = joint.axes.findIndex((axis) => axis.axis === "z");
    const project: ReturnType<typeof prepareProjectPhysicalJointVelocity> =
      prepareProjectPhysicalJointVelocity(joint.axes, timestep, joint.order);
    return (
      input: Omit<
        IAutoMoviePhysicalJointMotorCommand.IInput,
        "joint" | "timestep"
      >,
    ): IPhysicalJointMotorTerms => {
    /*
     * The bounded quaternion PD command of one joint for the solver's implicit
     * velocity motors.
     *
     * A per-axis positional motor measuring 2 asin(qi) while using the plain joint
     * axis as its Jacobian disagrees under compound rotations. The error is
     * therefore the geodesic rotation vector of target times inverse current, on
     * the short arc. Each axis drives an implicit velocity motor with damping d =
     * (c + k dt) strength-scaled plus passive damping and target speed (k e +
     * c_active w_target + f strength) / d_active+passive, the backward-Euler form
     * of PD with stiffness k = stiffness strength. With positive strength the
     * requested velocity is projected into the joint's limit box for the next
     * substep, read in its chart when it declares one, as the solver limits it. The
     * cap is the axis torque when any gain is active and zero otherwise. Saturation
     * is a demand forecast |d (speed - velocity)| > cap at the command's velocity,
     * before the substeps run.
     */
      const delta: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        input.target,
        AutoMovieEngineQuaternion.inverse(input.current),
      );
      const norm: number = Math.hypot(delta.x, delta.y, delta.z);
      const sign: number = delta.w < 0 ? -1 : 1;
      const scale: number =
      norm < 1e-12
        ? 2 * sign
        : (2 * Math.atan2(norm, Math.abs(delta.w)) * sign) / norm;
      const error: IAutoMovieVector3 = {
        x: delta.x * scale,
        y: delta.y * scale,
        z: delta.z * scale,
      };

      const withPosture: boolean = includePosture && input.feedForward !== undefined;
      const terms: readonly IPhysicalJointMotorAxisTerms[] = axes.map(
      ({ axis, read, passive }): IPhysicalJointMotorAxisTerms => {
        const k: number =
          axis.stiffness * input.strength * (input.stiffnessScale ?? 1);
        const active: number =
          axis.damping * input.strength * (input.dampingScale ?? 1);
        const implicitStep: number = k * timestep;
        const implicit: number = active + implicitStep;
        const divisor: number = implicit + passive;
        const angularError: number = read(error);
        const numerator: number =
          k * angularError + implicit * read(input.targetVelocity);
        const feed: number =
          (input.feedForward ? (read(input.feedForward) ?? 0) : 0) *
          input.strength;
        return {
          active: k,
          damping: active + passive + implicitStep,
          error: angularError,
          speed: divisor > 0 ? (numerator + feed) / divisor : 0,
          posture: withPosture && divisor > 0 ? numerator / divisor : 0,
        };
      },
    );
      function velocity(key: "speed" | "posture"): IAutoMovieVector3 {
        const requested: IAutoMovieVector3 = {
          x: terms[atX]?.[key] ?? 0,
          y: terms[atY]?.[key] ?? 0,
          z: terms[atZ]?.[key] ?? 0,
        };
        return input.strength > 0
          ? project(input.current, requested)
          : requested;
      }
      const requested: IAutoMovieVector3 = velocity("speed");
      const output: IAutoMoviePhysicalJointMotorCommand.IOutput = {
        axes: [],
        error: 0,
        saturated: [],
      };
      for (const [index, { axis, read, reverse }] of axes.entries()) {
        const term: IPhysicalJointMotorAxisTerms = terms[index]!;
        const { damping } = term;
        const speed: number = read(requested);
      // The torque this step drives toward one end of the axis; a joint whose
      // two directions differ in strength is bounded by that direction's.
        const demand: number = damping * (speed - read(input.velocity));
        const bound: number = demand < 0 ? reverse : axis.maximumTorque;
        const maximumTorque: number = term.active + damping > 0 ? bound : 0;
        output.axes.push({ axis: axis.axis, speed, damping, maximumTorque });
        output.error += term.error ** 2;
        if (Math.abs(demand) > bound) output.saturated.push(axis.axis);
      }
      output.error = Math.sqrt(output.error);
      return {
      commanded: output,
      posture:
        withPosture
          ? velocity("posture")
          : undefined,
    };
    };
  }

  interface IPhysicalJointMotorTerms {
    commanded: IAutoMoviePhysicalJointMotorCommand.IOutput;
    posture: IAutoMovieVector3 | undefined;
  }

  interface IPhysicalJointMotorAxisTerms {
    active: number;
    damping: number;
    error: number;
    speed: number;
    posture: number;
  }

  interface IPhysicalJointMotorCommandAxis {
    axis: IAutoMoviePhysicalJointAxis;
    read: (v: IAutoMovieVector3) => number;
    passive: number;
    reverse: number;
  }

  interface IProjectPhysicalJointVelocityAxis {
    read: (v: IAutoMovieVector3) => number;
    unit: IAutoMovieVector3;
    minimum: number;
    maximum: number;
  }
  interface ISolvePhysicalChainTargetJoint {
    joint: IAutoMoviePhysicalJoint;
    project: ReturnType<
      typeof AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation
    >;
    set: ReturnType<
      typeof AutoMovieEnginePhysics.prepareSetPhysicalTargetJointRotation
    >;
    axes: readonly ISolvePhysicalChainTargetAxis[];
  }

  interface ISolvePhysicalChainTargetAxis {
    unit: IAutoMovieVector3;
    turn: (angleDeg: number) => IAutoMovieQuaternion;
  }

  interface ISolvePhysicalChainTargetColumn {
    link: ISolvePhysicalChainTargetJoint;
    turn: (angleDeg: number) => IAutoMovieQuaternion;
    column: IAutoMovieVector3;
  }

  interface IPhysicalContactSupportGoalsPattern {
    pattern: IAutoMovieFootfallPattern;
    compute: ReturnType<
      typeof AutoMovieEnginePhysicalRecoverySupportGoals.prepareCompute
    >;
    balanced: boolean;
    limbs: readonly IPhysicalContactSupportGoalsLimb[];
  }

  interface IPhysicalContactSupportGoalsLimb {
    limb: IAutoMovieFootfallPattern["limbs"][number];
    contacts: readonly string[];
    identity: number;
    point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
    witnesses: readonly IPhysicalContactSupportGoalsWitness[];
    shapes: readonly IPhysicalContactSupportGoalsShape[];
    swing: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalRecoveryLimbSwing
    >;
  }

  interface IPhysicalContactSupportGoalsWitness {
    bone: string;
    point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  }

  interface IPhysicalContactSupportGoalsShape {
    bone: string;
    bounds: (pose: IAutoMovieRigidTransform) => number;
  }

  interface IPhysicalSupportRootDropLimb {
    bone: string;
    endpoint: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
    reached: boolean;
    path: readonly ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalJointPoint
    >[];
  }

  interface IPlanPhysicalFloorSupportTargetsLimb {
    limb: IAutoMovieFootfallPattern["limbs"][number];
    point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
    patch: readonly IPlanPhysicalFloorSupportTargetsPatch[];
  }

  interface IPlanPhysicalFloorSupportTargetsPatch {
    bone: string;
    bounds: readonly ((pose: IAutoMovieRigidTransform) => number)[] | undefined;
  }

  interface IPlanPhysicalFloorSupportTargetsStance {
    entry: IPlanPhysicalFloorSupportTargetsLimb;
    height: number | undefined;
    plane: number;
    fit: ReturnType<typeof preparePhysicalFloorChainFit>;
  }
  interface IPlanPhysicalSupportTargetsLimb {
    endpoint: string;
    bone: string;
    point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
    solve: ReturnType<
      typeof AutoMovieEnginePhysics.prepareSolvePhysicalChainTarget
    >;
  }

  function recordContact(
    left: IAutoMovieContactReceipt["a"],
    right: IAutoMovieContactReceipt["a"],
    aKey: string,
    bKey: string,
    input: Omit<IAutoMovieRecordPhysicalContact.IInput, "a" | "b">,
  ): IAutoMovieContactReceipt {
    const forward: boolean = aKey < bKey;
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      input.normal,
      forward ? 1 : -1,
    );
    const actual: IRecordPhysicalContactActual | undefined = input.appliedImpulse;
    const appliedImpulse: IRecordPhysicalContactActual | undefined =
      actual === undefined
        ? undefined
        : forward
          ? { ...actual }
          : { a: actual.b, b: actual.a };
    const a: IAutoMovieContactReceipt["a"] = forward ? left : right;
    const b: IAutoMovieContactReceipt["a"] = forward ? right : left;
    let receipt: IAutoMovieContactReceipt | undefined = input.active.find(
      (open: IAutoMovieContactReceipt): boolean =>
        sameContactSide(open.a, a) && sameContactSide(open.b, b),
    );
    if (!receipt) {
      const key: string = JSON.stringify(forward ? [aKey, bKey] : [bKey, aKey]);
      receipt = {
        id: `contact:${key}:${input.time}:${input.contacts.length}`,
        source: "solver",
        start: input.time,
        end: input.time,
        a: { ...a },
        b: { ...b },
        point: { ...input.point },
        normal,
        impulse: 0,
        separation: input.separation,
        compression: 0,
        samples: [],
      };
      input.active.push(receipt);
      input.contacts.push(receipt);
    }
    if (!input.found.includes(receipt)) input.found.push(receipt);
    receipt.end = input.time;
    receipt.impulse = (receipt.impulse ?? 0) + input.impulse;
    receipt.separation = Math.min(receipt.separation, input.separation);
    receipt.compression = Math.max(receipt.compression, -input.separation);
    const sample:
      | NonNullable<IAutoMovieContactReceipt["samples"]>[number]
      | undefined = receipt.samples!.at(-1);
    if (sample?.start === input.time) {
      const total: number = sample.impulse + input.impulse;
      if (input.impulse > 0) {
        sample.point = blendContactPoints(
          sample.point, sample.impulse, input.point, input.impulse,
        );
        if (sample.impulse === 0) sample.normal = normal;
      }
      if (sample.appliedImpulse !== undefined || appliedImpulse !== undefined)
        sample.appliedImpulse = {
          a:
            (sample.appliedImpulse?.a ?? sample.impulse) +
            (appliedImpulse?.a ?? input.impulse),
          b:
            (sample.appliedImpulse?.b ?? sample.impulse) +
            (appliedImpulse?.b ?? input.impulse),
        };
      if (appliedImpulse !== undefined) {
        const soft: IAutoMovieContactReceipt.ICompliantSample | undefined =
          sample.compliant;
        if (soft === undefined)
          sample.compliant = {
            point: { ...input.point },
            normal,
            separation: input.separation,
            appliedImpulse,
          };
        else {
          const previous: number = soft.appliedImpulse.a + soft.appliedImpulse.b;
          const added: number = appliedImpulse.a + appliedImpulse.b;
          if (added > 0) {
            soft.point = blendContactPoints(soft.point, previous, input.point, added);
            if (previous === 0) soft.normal = normal;
          }
          soft.separation = Math.min(soft.separation, input.separation);
          soft.appliedImpulse.a += appliedImpulse.a;
          soft.appliedImpulse.b += appliedImpulse.b;
        }
      }
      sample.impulse = total;
      sample.separation = Math.min(sample.separation, input.separation);
      sample.compression = Math.max(sample.compression, -input.separation);
    } else
      receipt.samples!.push({
        start: input.time,
        end: input.time + input.dt,
        impulse: input.impulse,
        ...(appliedImpulse === undefined
          ? {}
          : {
              appliedImpulse: { ...appliedImpulse },
              compliant: {
                appliedImpulse,
                point: { ...input.point },
                normal: { ...normal },
                separation: input.separation,
              },
            }),
        point: { ...input.point },
        normal,
        separation: input.separation,
        compression: Math.max(0, -input.separation),
      });
    return receipt;
  }

  function blendContactPoints(
    a: IAutoMovieVector3,
    first: number,
    b: IAutoMovieVector3,
    second: number,
  ): IAutoMovieVector3 {
    const total: number = first + second;
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(a, first / total),
      AutoMovieEngineVector3.scale(b, second / total),
    );
  }

  interface ISampleContactSurfaceResponseContact {
    receipt: IAutoMovieContactReceipt;
    events: (t: number) => IAutoMovieContactReceipt[];
    geometric: number | undefined;
  }

  interface ILinearizePhysicalSeparationSide {
    separation: number;
    normal: IAutoMovieVector3;
    witnesses: readonly ILinearizePhysicalSeparationWitness[];
  }

  interface ILinearizePhysicalSeparationWitness {
    pointA: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
    pointB: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
    difference: IAutoMovieVector3;
  }

  interface IWarmPhysicalSupportTargetsJoint {
    relative: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalJointRelativeRotation
    >;
    project: ReturnType<
      typeof AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation
    >;
    set: ReturnType<
      typeof AutoMovieEnginePhysics.prepareSetPhysicalTargetJointRotation
    >;
  }

  interface IImpactRecoilJoint {
    bone: AutoMovieHumanoidBone;
    constraint: IAutoMovieJointConstraint | null;
    clamp: ((joint: IAutoMovieJointPose) => IAutoMovieJointPose) | null;
    scaled: (value: number | null) => number | null;
  }

  interface IPhysicalAuthoredCenterSegment {
    bone: string;
    centerOfMass: IAutoMovieVector3;
    share: number;
  }

  interface IAdvancePhysicalOwnershipJoint {
    joint: IAutoMoviePhysicalJoint;
    parent: number;
  }

  interface IAccumulatePhysicalMotorTorquesLink {
    index: number;
    joint: IAutoMoviePhysicalJoint;
    parent: number;
  }

  interface IConfigurePhysicalJointMotorAxis {
    forward: number;
    reverse: number;
  }

  interface ITrackPhysicalBalanceTargetsLimb {
    limb: IAutoMovieFootfallPattern["limbs"][number];
    first: IAutoMoviePhysicalJoint | undefined;
    chain: IAutoMoviePhysicalJoint[];
    compute: ReturnType<typeof AutoMovieEnginePhysicalSwingReference.prepareCompute>;
    pose: ReturnType<typeof AutoMovieEnginePhysicalSwingReference.preparePose>;
    rigids: readonly ITrackPhysicalBalanceTargetsRigid[];
  }

  interface ITrackPhysicalBalanceTargetsRigid {
    bone: string;
    rigid: AutoMovieEngineXpbdBody;
  }

  interface ITrackPhysicalRootSupportTargetsLimb {
    chain: readonly string[];
    bones: readonly string[];
  }

  interface IPhysicalRootTransitionsLimb {
    bone: string;
    carriers: readonly AutoMovieEngineXpbdBody[];
  }
}

/*
 * Whether each principal moment is positive.
 */
function positiveMoments(value: IAutoMovieVector3): boolean {
  return value.x > 0 && value.y > 0 && value.z > 0;
}

const IDENTITY: IAutoMovieTransform = AutoMovieEngineTransform.identity();

/*
 * How much a transform's scale multiplies a solid's volume.
 */
function scaleVolume(t: IAutoMovieTransform): number {
  return t.scale.x * t.scale.y * t.scale.z;
}

/*
 * Apply a full TRS transform to a local point.
 */
function applyTransform(
  t: IAutoMovieTransform,
  p: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    t.translation,
    AutoMovieEngineQuaternion.rotateVector(t.rotation, {
      x: p.x * t.scale.x,
      y: p.y * t.scale.y,
      z: p.z * t.scale.z,
    }),
  );
}

interface IDerivePhysicalProfileValue {
  mass: number;
  center: IAutoMovieVector3;
  extent: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  shape: IAutoMoviePhysicalShape;
}

interface IDistributePhysicalSupportWrenchForce {
  bone: string;
  point: IAutoMovieVector3;
  force: IAutoMovieVector3;
  friction: number;
}

/*
 * Scale one input deflection down the recoil chain. An absent or zero push is
 * represented as `null`, the pose model's resting axis, so a zero-excluding ROM
 * does not drag an untouched axis to its minimum and the resulting pose remains
 * legal under the same validator. A non-zero deflection stays explicit for the
 * shared whole-joint ROM clamp.
 */
function prepareScaledPushAxis(
  scale: number,
): (value: number | null) => number | null {
  return (value: number | null): number | null => {
    if (value === null) return null;
    const scaled: number = value * scale;
    return scaled === 0 ? null : scaled;
  };
}

function readPushAxis(value: number | undefined): number | null {
  return value === undefined || value === 0 ? null : value;
}

/*
 * One side's frozen patch along a normal; the given witnesses when the patch is
 * empty.
 */
type PhysicalContactFeatureAtBand = (
  pose: IAutoMovieRigidTransform,
  direction: IAutoMovieVector3,
  band: number,
) => IAutoMovieVector3[];

function prepareSide(
  featureA: PhysicalContactFeatureAtBand,
  featureB: PhysicalContactFeatureAtBand,
): (
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
  normal: IAutoMovieVector3,
  band: number,
  separation: number,
  fallback: AutoMovieEnginePhysicsContactTypes.IPoint[],
) => AutoMovieEnginePhysics.IPhysicalSeparationSide {
  return (
    poseA: IAutoMovieRigidTransform,
    poseB: IAutoMovieRigidTransform,
    normal: IAutoMovieVector3,
    band: number,
    separation: number,
    fallback: AutoMovieEnginePhysicsContactTypes.IPoint[],
  ): AutoMovieEnginePhysics.IPhysicalSeparationSide => {
    const patch: AutoMovieEnginePhysicsContactTypes.IPoint[] =
      AutoMovieEnginePhysics.readPhysicalShapeContactManifold(
        band,
        featureA(poseA, normal, band),
        featureB(poseB, AutoMovieEngineVector3.scale(normal, -1), band),
        normal,
      );
    const localA: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareLocal(poseA);
    const localB: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareLocal(poseB);
    return {
      normal,
      separation,
      witnesses: (patch.length ? patch : fallback).map(
        (
          point: AutoMovieEnginePhysicsContactTypes.IPoint,
        ): AutoMovieEnginePhysics.IPhysicalSeparationWitness => ({
          localA: localA(point.pointA),
          localB: localB(point.pointB),
          difference: AutoMovieEngineVector3.subtract(point.pointB, point.pointA),
        }),
      ),
    };
  };
}

/*
 * A world point in a pose's frame.
 */
function prepareLocal(
  pose: IAutoMovieRigidTransform,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    pose.rotation,
  );
  const { position } = pose;
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, position),
    );
}

interface IPhysicalAuthoredCenterResult {
  center: IAutoMovieVector3;
  velocity: IAutoMovieVector3;
}

/*
 * Borrowed world transforms for one candidate.
 */
type Poses = Readonly<Record<string, IAutoMovieRigidTransform>>;

/*
 * A model bone at rest, in the model frame.
 */
interface IPhysicalRestBone {
  bone: string;
  parent: string | null;
  neutral: IAutoMovieRigidTransform;
}

/*
 * Whether two contact sides name the same shape.
 */
function sameContactSide(
  a: IAutoMovieContactReceipt["a"],
  b: IAutoMovieContactReceipt["a"],
): boolean {
  return (
    a.body === b.body &&
    a.bone === b.bone &&
    a.shape === b.shape &&
    a.material === b.material
  );
}

/*
 * What two support limbs share when their floor rows are the same.
 */
/*
 * The immutable cyclic plane order, independent of every input tensor.
 */
const PAIRS: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [1, 2],
];

/*
 * Companion types of physicalShapeContactManifold.
 */

/*
 * A point in the contact plane.
 */
interface IFlat {
  /*
   * Coordinate along the plane's first axis, metres.
   */
  x: number;

  /*
   * Coordinate along the plane's second axis, metres.
   */
  y: number;
}

/*
 * The height along `n` at which the line through `p` along `n` meets a feature:
 * its plane for three or more points, the segment's line for two, the point's
 * own height for one.
 */
function prepareHeight(
  feature: readonly IAutoMovieVector3[],
  n: IAutoMovieVector3,
): (p: IAutoMovieVector3) => number {
  const first: IAutoMovieVector3 = feature[0]!;
  let best: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let area: number = 0;
  for (let i: number = 1; i < feature.length; i++)
    for (let j: number = i + 1; j < feature.length; j++) {
      const m: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(feature[i]!, first),
        AutoMovieEngineVector3.subtract(feature[j]!, first),
      );
      if (AutoMovieEngineVector3.length(m) > area) {
        area = AutoMovieEngineVector3.length(m);
        best = m;
      }
    }
  const facing: number = AutoMovieEngineVector3.dot(best, n);
  if (area > 0 && Math.abs(facing) > 0)
    return (p: IAutoMovieVector3): number =>
      AutoMovieEngineVector3.dot(
        best,
        AutoMovieEngineVector3.subtract(first, p),
      ) / facing;
  if (feature.length >= 2) {
    // A segment: the point of the segment whose projection is nearest p's.
    let far: IAutoMovieVector3 = first;
    for (const q of feature)
      if (
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(q, first),
        ) >
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(far, first),
        )
      )
        far = q;
    function flat(q: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        q,
        AutoMovieEngineVector3.scale(n, AutoMovieEngineVector3.dot(q, n)),
      );
    }
    const origin: IAutoMovieVector3 = flat(first);
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      flat(far),
      origin,
    );
    const length: number = AutoMovieEngineVector3.dot(d, d);
    const low: number = AutoMovieEngineVector3.dot(first, n);
    const rise: number = AutoMovieEngineVector3.dot(far, n) - low;
    return (p: IAutoMovieVector3): number => {
      const s: number =
        length > 0
          ? Math.max(
              0,
              Math.min(
                1,
                AutoMovieEngineVector3.dot(
                  AutoMovieEngineVector3.subtract(flat(p), origin),
                  d,
                ) / length,
              ),
            )
          : 0;
      return low + s * rise;
    };
  }
  const alone: number = AutoMovieEngineVector3.dot(first, n);
  return (): number => alone;
}

/*
 * A unit vector perpendicular to a unit vector.
 */
function perpendicular(n: IAutoMovieVector3): IAutoMovieVector3 {
  const seed: IAutoMovieVector3 =
    Math.abs(n.x) <= Math.abs(n.y) && Math.abs(n.x) <= Math.abs(n.z)
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(n.y) <= Math.abs(n.z)
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };
  const v: IAutoMovieVector3 = AutoMovieEngineVector3.cross(n, seed);
  return AutoMovieEngineVector3.scale(v, 1 / AutoMovieEngineVector3.length(v));
}

/*
 * Counter-clockwise convex hull, merging points within the band; one or two
 * points for a degenerate set.
 */
function hull(points: readonly IFlat[], band: number): IFlat[] {
  const sorted: IFlat[] = [...points].sort(
    (p: IFlat, q: IFlat): number => p.x - q.x || p.y - q.y,
  );
  const unique: IFlat[] = [];
  for (const p of sorted)
    if (
      !unique.some(
        (q: IFlat): boolean => Math.hypot(p.x - q.x, p.y - q.y) <= band,
      )
    )
      unique.push(p);
  if (unique.length <= 2) return unique;
  function half(list: readonly IFlat[]): IFlat[] {
    const chain: IFlat[] = [];
    for (const p of list) {
      while (
        chain.length >= 2 &&
        cross(chain[chain.length - 2]!, chain[chain.length - 1]!, p) <= 0
      )
        chain.pop();
      chain.push(p);
    }
    chain.pop();
    return chain;
  }
  const result: IFlat[] = [...half(unique), ...half([...unique].reverse())];
  if (result.length >= 3) return result;
  // Collinear: the two extreme points.
  return [unique[0]!, unique[unique.length - 1]!];
}

/*
 * The intersection of two hulls; empty when two crossing segments meet at one
 * point.
 */
function intersect(a: IFlat[], b: IFlat[], band: number): IFlat[] {
  if (a.length === 1) return [a[0]!];
  if (b.length === 1) return [b[0]!];
  if (a.length >= 3) return clip(b, a);
  if (b.length >= 3) return clip(a, b);
  // Two segments: an overlap only when they are collinear.
  const da: IFlat = { x: a[1]!.x - a[0]!.x, y: a[1]!.y - a[0]!.y };
  const la: number = Math.hypot(da.x, da.y);
  const offsets: number[] = b.map(
    (p: IFlat): number =>
      Math.abs(da.x * (p.y - a[0]!.y) - da.y * (p.x - a[0]!.x)) / la,
  );
  if (offsets.some((offset: number): boolean => offset > band)) return [];
  function along(p: IFlat): number {
    return ((p.x - a[0]!.x) * da.x + (p.y - a[0]!.y) * da.y) / (la * la);
  }
  const low: number = Math.max(0, Math.min(along(b[0]!), along(b[1]!)));
  const high: number = Math.min(1, Math.max(along(b[0]!), along(b[1]!)));
  if (low > high) return [];
  function at(t: number): IFlat {
    return {
      x: a[0]!.x + da.x * t,
      y: a[0]!.y + da.y * t,
    };
  }
  return low === high ? [at(low)] : [at(low), at(high)];
}

/*
 * A polygon (Sutherland-Hodgman) or a segment (Cyrus-Beck) clipped by a
 * counter-clockwise convex polygon.
 */
function clip(subject: IFlat[], window: IFlat[]): IFlat[] {
  if (subject.length === 2) {
    const s: IFlat = subject[0]!;
    const e: IFlat = subject[1]!;
    let low: number = 0;
    let high: number = 1;
    for (let i: number = 0; i < window.length; i++) {
      const p: IFlat = window[i]!;
      const q: IFlat = window[(i + 1) % window.length]!;
      const ds: number = cross(p, q, s);
      const de: number = cross(p, q, e);
      if (ds < 0 && de < 0) return [];
      if (ds < 0) low = Math.max(low, ds / (ds - de));
      else if (de < 0) high = Math.min(high, ds / (ds - de));
    }
    if (low > high) return [];
    function at(t: number): IFlat {
      return {
        x: s.x + (e.x - s.x) * t,
        y: s.y + (e.y - s.y) * t,
      };
    }
    return low === high ? [at(low)] : [at(low), at(high)];
  }
  let output: IFlat[] = subject;
  for (let i: number = 0; i < window.length && output.length; i++) {
    const p: IFlat = window[i]!;
    const q: IFlat = window[(i + 1) % window.length]!;
    const input: IFlat[] = output;
    output = [];
    for (let j: number = 0; j < input.length; j++) {
      const s: IFlat = input[j]!;
      const e: IFlat = input[(j + 1) % input.length]!;
      const ds: number = cross(p, q, s);
      const de: number = cross(p, q, e);
      if (ds >= 0) output.push(s);
      if (ds >= 0 !== de >= 0) output.push(cut(s, e, ds, de));
    }
  }
  return output;
}

/*
 * Where an edge crosses the clip line.
 */
function cut(s: IFlat, e: IFlat, ds: number, de: number): IFlat {
  const t: number = ds / (ds - de);
  return { x: s.x + (e.x - s.x) * t, y: s.y + (e.y - s.y) * t };
}

/*
 * Twice the signed area of the triangle `p q r`; positive when `r` lies left of
 * `p -> q`.
 */
function cross(p: IFlat, q: IFlat, r: IFlat): number {
  return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
}

/*
 * Whether a shape is a core swept by a ball: a sphere or a capsule.
 */
function round(
  shape: IAutoMoviePhysicalShape,
): shape is IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule {
  return shape.kind === "sphere" || shape.kind === "capsule";
}

/*
 * The ball radius a shape is swept by; zero for a polytope.
 */
function radius(shape: IAutoMoviePhysicalShape): number {
  return round(shape) ? shape.radius : 0;
}

/*
 * A shape's core: a round shape without its ball, whose support is its centre
 * or its axis end (`physicalShapeSupport`); a polytope as it is.
 */
function cored(shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape {
  return round(shape) ? { ...shape, radius: 0 } : shape;
}

/*
 * The closed-form contact of two round shapes. Where the cores meet, no
 * direction is nearest: crossing axes take their common perpendicular, turned
 * from the first centre toward the second, and otherwise the first capsule's
 * local X axis, or the first sphere's, which is perpendicular to every capsule
 * axis it lies along, as `physicalShapeNearest` chooses for a core it meets.
 */
function prepareRoundContact(
  shape: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
  frame: ReturnType<typeof preparePhysicalShapeFrame> =
    preparePhysicalShapeFrame(shape),
): IRoundContact {
  return {
    kind: shape.kind,
    radius: shape.radius,
    axis: prepareAxis(shape),
    frame,
  };
}

function readRoundPair(
  shapeA: IRoundContact,
  shapeB: IRoundContact,
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
): IAutoMoviePhysicalShapePairContact {
  const turned: boolean = shapeA.kind === "sphere" && shapeB.kind === "capsule";
  const a: IPhysicalShapeFrame = shapeA.frame(poseA);
  const b: IPhysicalShapeFrame = shapeB.frame(poseB);
  const [a0, a1]: [IAutoMovieVector3, IAutoMovieVector3] = shapeA.axis(a);
  const [b0, b1]: [IAutoMovieVector3, IAutoMovieVector3] = shapeB.axis(b);
  const closest: IAutoMovieClosestSegmentPoints =
    AutoMovieEngineMath.closestPointsBetweenSegments(a0, a1, b0, b1);
  let normal: IAutoMovieVector3;
  if (closest.distance > 1e-12)
    normal = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(closest.pointB, closest.pointA),
      1 / closest.distance,
    );
  else {
    const spanA: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(a1, a0);
    const spanB: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b1, b0);
    const common: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      spanA,
      spanB,
    );
    const sine: number = AutoMovieEngineVector3.length(common);
    if (
      sine >
      1e-12 *
        AutoMovieEngineVector3.length(spanA) *
        AutoMovieEngineVector3.length(spanB)
    ) {
      const toward: number = AutoMovieEngineVector3.dot(
        common,
        AutoMovieEngineVector3.subtract(b.centre, a.centre),
      );
      normal = AutoMovieEngineVector3.scale(
        common,
        (toward < 0 ? -1 : 1) / sine,
      );
    } else
      normal = AutoMovieEngineQuaternion.rotateVector(
        turned ? b.rotation : a.rotation,
        { x: 1, y: 0, z: 0 },
      );
  }
  return {
    distance: closest.distance - shapeA.radius - shapeB.radius,
    normal,
    pointA: AutoMovieEngineVector3.addScaled(
      closest.pointA,
      normal,
      shapeA.radius,
    ),
    pointB: AutoMovieEngineVector3.addScaled(
      closest.pointB,
      normal,
      -shapeB.radius,
    ),
  };
}

/*
 * A round shape's core as world segment ends: a sphere's centre twice, a
 * capsule's axis ends along its local Y.
 */
function prepareAxis(
  shape: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
): (
  at: IPhysicalShapeFrame,
) => [IAutoMovieVector3, IAutoMovieVector3] {
  if (shape.kind === "sphere") return (at) => [at.centre, at.centre];
  const end: IAutoMovieVector3 = { x: 0, y: shape.halfLength, z: 0 };
  return (at) => {
    const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      at.rotation,
      end,
    );
    return [
      AutoMovieEngineVector3.subtract(at.centre, half),
      AutoMovieEngineVector3.add(at.centre, half),
    ];
  };
}

/*
 * One shape of a pair, with its wires and the readers of the other.
 */
interface IShapeContact {
  frame: ReturnType<typeof preparePhysicalShapeFrame>;
  wires: AutoMovieEnginePhysicsPairDistanceTypes.IWires;
  readonly [CONTACT_BOX_CORNERS]?: readonly IAutoMovieVector3[];
  readonly [CONTACT_SUPPORT_FRAME]?: boolean;
  bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>;
  nearest: ShapeNearest;
  radius: number;
  place: ReturnType<typeof preparePlaceShapeSupport>;
  support: ReturnType<typeof prepareReadShapeSupport>;
  round: IRoundContact | null;
}

const CONTACT_BOX_CORNERS: unique symbol = Symbol("contactBoxCorners");
const CONTACT_SUPPORT_FRAME: unique symbol = Symbol("contactSupportFrame");

/* Bind the private wire endpoints only when their signed corners agree. */
function readContactBoxCorners(
  wires: AutoMovieEnginePhysicsPairDistanceTypes.IWires,
): readonly IAutoMovieVector3[] | undefined {
  const corners: IAutoMovieVector3[] = [];
  const edges = physicalBoxEdges;
  for (const [edge, [a, b]] of edges.entries()) {
    const [from, to] = wires.segments[edge]!;
    if (!keep(a, from) || !keep(b, to)) return undefined;
  }
  return corners;

  function keep(index: number, point: IAutoMovieVector3): boolean {
    const previous: IAutoMovieVector3 | undefined = corners[index];
    if (previous === undefined) {
      corners[index] = point;
      return true;
    }
    return (
      Object.is(previous.x, point.x) &&
      Object.is(previous.y, point.y) &&
      Object.is(previous.z, point.z)
    );
  }
}

const SHAPE_NEAREST_AT: unique symbol = Symbol("shapeNearestAt");

type ShapeNearestAt = ReturnType<
  typeof preparePhysicalShapeNearestQuery
>;

type ShapeNearest = ReturnType<
  typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest
> & IShapeNearestStage;

interface IShapeNearestStage {
  readonly [SHAPE_NEAREST_AT]?: ShapeNearestAt;
}

interface IRoundContact {
  kind: "sphere" | "capsule";
  radius: number;
  axis: ReturnType<typeof prepareAxis>;
  frame: ReturnType<typeof preparePhysicalShapeFrame>;
}

interface ICompliantShape {
  round: (() => IRoundContact) | undefined;
  convex: (() => IShapeContact) | undefined;
}

/* Keep each preparation refusal at the affected pair's original read. */
function prepareCompliantShape(
  shape: IAutoMoviePhysicalShape,
  hasPolytope: boolean,
): ICompliantShape {
  function prepareRound(): ICompliantShape["round"] {
    if (!round(shape)) return undefined;
    try {
      const prepared: IRoundContact = prepareRoundContact(shape);
      return () => prepared;
    } catch (error) {
      return () => {
        throw error;
      };
    }
  }
  if (!hasPolytope) return { round: prepareRound(), convex: undefined };
  try {
    const convex: IShapeContact = AutoMovieEnginePhysics.prepareShapeContact(
      shape,
    );
    const rounded: IRoundContact | null = convex.round;
    return {
      round: rounded === null ? undefined : () => rounded,
      convex: () => convex,
    };
  } catch (error) {
    return {
      round: prepareRound(),
      convex: () => {
        throw error;
      },
    };
  }
}

/*
 * A box's face normal and its half extent along it.
 */
interface ISupportingFace {
  axis: IAutoMovieVector3;
  extent: number;
}

/*
 * The rounding a supporting plane is read within, metres or a unit vector's
 * length: far above the rounding of world metres, far below any collider's
 * size.
 */
const ROUNDING: number = 1e-8;

/*
 * A box's six face normals in its own frame.
 */
const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: -1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: -1, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: 0, y: 0, z: -1 },
];

/*
 * A bound segment, by its scene body's and its own position.
 */
interface ISegment {
  body: number;
  segment: number;
}

interface IProjectPhysicalJointVelocityConstraint {
  gradient: IAutoMovieVector3;
  minimum: number;
  maximum: number;
}

interface IRecordPhysicalContactActual {
  a: number;
  b: number;
}

const EMBED_SPEED: number = 6 as const;

// m/s above which a penetrable body is pierced, not bounced

const THROUGH_SPEED: number = 14 as const;

// m/s above which a very soft body is passed clean through

const THROUGH_TRANSFER: number = 0.3 as const;

// fraction of momentum a pass-through still imparts

type ImpactCoefficient = "restitution" | "hardness" | "penetrability";

function assertImpactMass(label: "a" | "b", mass: number): void {
  if (mass <= 0)
    throw new RangeError(
      `impact body ${label} mass must be > 0, but was ${mass}`,
    );
}

function assertImpactCoefficient(
  label: "a" | "b",
  name: ImpactCoefficient,
  value: number,
): void {
  if (value < 0 || value > 1)
    throw new RangeError(
      `impact body ${label} ${name} must be within [0, 1], but was ${value}`,
    );
}

function assertImpactBody(
  label: "a" | "b",
  body: IAutoMovieImpactBodyState,
): void {
  assertImpactMass(label, body.mass);
  assertImpactCoefficient(label, "restitution", body.restitution);
  assertImpactCoefficient(label, "hardness", body.hardness);
  assertImpactCoefficient(label, "penetrability", body.penetrability);
}

/*
 * Independent twist coordinate of one admitted joint rotation.
 */
function prepareAngle(
  axis: IAutoMoviePhysicalJointAxis,
): (rotation: IAutoMovieRigidTransform["rotation"]) => number {
  const read: (v: IAutoMovieVector3) => number = prepareComponent(axis.axis);
  return (rotation) => {
    const sign: number = rotation.w < 0 ? -1 : 1;
    return 2 * Math.atan2(read(rotation) * sign, Math.abs(rotation.w));
  };
}

/*
 * The reader of one named component.
 */
function prepareComponent(
  axis: IAutoMoviePhysicalJointAxis["axis"],
): (v: IAutoMovieVector3) => number {
  return axis === "x" ? (v) => v.x : axis === "y" ? (v) => v.y : (v) => v.z;
}

interface IResolvePhysicalSupportRedundancyCoordinate {
  /*
   * The joint's position among the input's joints.
   */
  at: number;
  joint: IAutoMoviePhysicalJoint;
  axis: IAutoMoviePhysicalJointAxis;
}

interface IResolvePhysicalSupportRedundancyEffect {
  column: number;
  projection: number;
  effect: number;
}

interface IResolvePhysicalSupportRedundancyLimb {
  bone: string;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  witnesses: readonly IResolvePhysicalSupportRedundancyWitness[];
}

interface IResolvePhysicalSupportRedundancyWitness {
  bone: string;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
}

interface IResolvePhysicalSupportRedundancyJoint {
  relative: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalJointRelativeRotation
  >;
  project: ReturnType<
    typeof AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation
  >;
  set: ReturnType<
    typeof AutoMovieEnginePhysics.prepareSetPhysicalTargetJointRotation
  >;
  touched: readonly boolean[];
  rotation: (
    values: readonly number[],
  ) => IAutoMovieRigidTransform["rotation"];
}

interface IResolvePhysicalSupportRedundancyProbe {
  joint: IResolvePhysicalSupportRedundancyJoint;
  angle: (rotation: IAutoMovieRigidTransform["rotation"]) => number;
}

interface IResolvePhysicalSupportRedundancyRebuild {
  joint: IResolvePhysicalSupportRedundancyJoint;
  indices: readonly number[];
}

/*
 * The singular value below which the step is damped, over the chain's longest
 * lever (Nakamura and Hanafusa 1986's epsilon, set relative to the chain).
 */
const DAMPING_THRESHOLD: number = 0.05;

/*
 * The damping at a singular chain, over its longest lever (their lambda_0).
 */
const DAMPING_MAXIMUM: number = 0.05;

/*
 * The largest joint step per iteration, radians: Buss 2004's clamp on a damped
 * step far from the goal, Section 5.
 */
const MAXIMUM_STEP: number = 0.5;

/*
 * The smallest eigenvalue of a symmetric 3 x 3 matrix in closed form (Smith
 * 1961, "Eigenvalues of a symmetric 3 x 3 matrix", Communications of the ACM
 * 4(4) p.168).
 */
function smallestEigenvalue(m: readonly (readonly number[])[]): number {
  function a(i: number, j: number): number {
    return m[i]![j]!;
  }
  const p1: number = a(0, 1) ** 2 + a(0, 2) ** 2 + a(1, 2) ** 2;
  const q: number = (a(0, 0) + a(1, 1) + a(2, 2)) / 3;
  const p2: number =
    (a(0, 0) - q) ** 2 + (a(1, 1) - q) ** 2 + (a(2, 2) - q) ** 2 + 2 * p1;
  if (p2 <= 0) return q;
  const p: number = Math.sqrt(p2 / 6);
  function b(i: number, j: number): number {
    return (a(i, j) - (i === j ? q : 0)) / p;
  }
  const det: number = AutoMovieEngineMatrix3.determinantOfRows([
    [b(0, 0), b(0, 1), b(0, 2)],
    [b(1, 0), b(1, 1), b(1, 2)],
    [b(2, 0), b(2, 1), b(2, 2)],
  ]);
  const phi: number = Math.acos(Math.min(1, Math.max(-1, det / 2))) / 3;
  return q + 2 * p * Math.cos(phi + (2 * Math.PI) / 3);
}

/*
 * The solution of a 3 x 3 system by Cramer's rule; none when singular.
 */
function solve3(
  m: readonly (readonly number[])[],
  r: IAutoMovieVector3,
): IAutoMovieVector3 | undefined {
  const d: number = AutoMovieEngineMatrix3.determinantOfRows(m);
  if (d === 0) return undefined;
  const v: number[] = [r.x, r.y, r.z];
  function replaced(k: number): number[][] {
    return m.map((row: readonly number[], i: number): number[] =>
      row.map((value: number, j: number): number => (j === k ? v[i]! : value)),
    );
  }
  return {
    x: AutoMovieEngineMatrix3.determinantOfRows(replaced(0)) / d,
    y: AutoMovieEngineMatrix3.determinantOfRows(replaced(1)) / d,
    z: AutoMovieEngineMatrix3.determinantOfRows(replaced(2)) / d,
  };
}

/*
 * The impulse a body receives, the combined impulse times its signed gain; null
 * for a kinematic body.
 */
function transfer(
  body: AutoMovieEngineXpbdBody,
  combined: IAutoMovieVector3,
  gain: number,
): IAutoMovieVector3 | null {
  if (!body.isDynamic()) return null;
  return AutoMovieEngineVector3.scale(combined, gain);
}

/*
 * The normal share of the impulse a body actually received, along its side's
 * sign; zero when it received none.
 */
function received(
  impulse: IAutoMovieVector3 | null,
  normal: IAutoMovieVector3,
  sign: number,
): number {
  return impulse
    ? Math.max(0, sign * AutoMovieEngineVector3.dot(normal, impulse))
    : 0;
}

/*
 * Directional point inverse mass `1/m + (r x n) . I^-1 (r x n)` with the
 * rotated full inertia; zero for a kinematic body.
 */
function inverseMass(
  body: AutoMovieEngineXpbdBody,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): number {
  if (!body.isDynamic()) return 0;
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    AutoMovieEngineVector3.subtract(point, body.worldCom()),
    normal,
  );
  return (
    body.inverseMass() +
    AutoMovieEngineVector3.dot(cross, body.inverseInertia(cross))
  );
}

interface ITrackPhysicalBalanceTargetsRoot {
  bone: string;
  pose: IAutoMovieRigidTransform;
}

interface ITrackPhysicalBalanceTargetsFadingItem {
  swing: IAutoMovieStepPlanner.IStep;
  chain: IAutoMoviePhysicalJoint[];
  actual: Record<string, IAutoMovieRigidTransform>;
  compute: ReturnType<typeof AutoMovieEnginePhysicalSwingReference.prepareCompute>;
}

/*
 * One of a segment's collider lists with the key its defects are reported
 * under.
 */
interface IShapeList {
  /*
   * The list's field name in the segment.
   */
  key: string;

  /*
   * The list's colliders.
   */
  shapes: readonly IAutoMoviePhysicalShape[];
}

/*
 * Parent-relative spatial derivatives include transport by the parent's actual
 * angular velocity.
 */
function relative(
  child: IAutoMovieSamplePhysicalTarget.IResult,
  parent?: IAutoMovieSamplePhysicalTarget.IResult,
): IAutoMovieSamplePhysicalTarget.IResult {
  if (!parent) return child;
  const inverse: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.inverse(parent.pose.rotation);
  const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    child.pose.position,
    parent.pose.position,
  );
  return {
    pose: {
      position: AutoMovieEngineQuaternion.rotateVector(inverse, displacement),
      rotation: AutoMovieEngineQuaternion.multiply(
        inverse,
        child.pose.rotation,
      ),
    },
    velocity: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.subtract(child.velocity, parent.velocity),
        AutoMovieEngineVector3.cross(parent.angularVelocity, displacement),
      ),
    ),
    angularVelocity: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(
        child.angularVelocity,
        parent.angularVelocity,
      ),
    ),
  };
}
