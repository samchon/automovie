// Ported from IHMC Open Robotics Software (Apache-2.0), 201903_Stable:
// ihmc-common-walking-control-modules/src/main/java/us/ihmc/
// commonWalkingControlModules/capturePoint/
// ReferenceCentroidalMomentumPivotLocationsCalculator.java
// setSymmetricEntryCMPConstantOffsets l.262-280,
// computeSupportFootReferenceCMPsDuringSingleSupport l.404-439,
// computeFootstepCentroid l.505-511, addPredictedContactPointsToPolygon
// l.522-544, computeEntryCMPForSupportFoot l.546-554, computeEntryCMP
// l.578-610, computeExitCMPForSupportFoot l.612-627, computeExitCMP
// l.658-718, constrainCMPAccordingToSupportPolygonAndUserOffsets l.735-760
// and computeFinalCMPBetweenSupportFeet l.766-797.
import {
  AutoMovieEnginePhysicalIcpPlannerTools,
} from "./AutoMovieEnginePhysicalIcpPlannerTools";
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";

/**
 * The reference pivots of IHMC's 201903 ICP planner with two pivots per support
 * (`ReferenceCentroidalMomentumPivotLocationsCalculator`): the support foot's
 * entry and exit pivots and the final pivot between two feet.
 *
 * A foot is its sole frame on the floor and its support polygon's vertices in
 * that frame (x forward, y to the left, metres), as the reference's
 * `supportFootPolygonsInSoleZUpFrame` and a footstep's predicted contact points
 * or default foot polygon (l.522-544). Pivots are world floor points.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/ReferenceCentroidalMomentumPivotLocationsCalculator.java
 */
export namespace AutoMovieEnginePhysicalIcpPlannerCmps {
  /** A foot on the floor. */
  export interface IFoot {
    /** Which foot, for the sign of the inside offsets. */
    side: "left" | "right";

    /** The sole frame on the floor. */
    frame: AutoMovieEnginePhysicalPlanarPolygon.IFrame;

    /** The support polygon's vertices in the sole frame, any order, metres. */
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];
  }

  /** The pivot parameters. */
  export interface IParameters {
    /**
     * The entry pivot's offset from the foot's centroid, forward and inside,
     * metres.
     */
    entryOffset: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The exit pivot's offset, forward and inside, metres. */
    exitOffset: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The entry pivot's forward offset bounds, metres. */
    entryBounds: IBounds;

    /** The exit pivot's forward offset bounds, metres. */
    exitBounds: IBounds;

    /** The share of the step length added to the forward offset. */
    stepLengthFactor: number;

    /** How far inside the foot's edges a pivot stays, metres. */
    safeDistance: number;

    /**
     * Where between the first foot's centroid and the second's the final pivot
     * sits, 0.5 for the feet's joint centroid.
     */
    chicken: number;
  }

  /** A closed interval. */
  export interface IBounds {
    /** The least value. */
    min: number;

    /** The greatest value. */
    max: number;
  }

  /**
   * The support foot's entry pivot when no previous foot is known: its centroid
   * offset forward by the step-length share toward the sole origin plus the
   * entry offset, clamped to the entry bounds, then the inside offset,
   * projected onto the foot shrunk by the safe distance
   * (`computeEntryCMPForSupportFoot` l.546-554, `computeEntryCMP` l.578-610
   * with no previous centroid or exit pivot, as l.413-414 calls it).
   *
   * @param foot The support foot.
   * @param parameters The parameters.
   * @returns The entry pivot.
   */
  export function entry(foot: IFoot, parameters: IParameters): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return preparePivots(foot, parameters).entry();
  }

  /**
   * The support foot's exit pivot toward the upcoming foot, the last one of the
   * plan: the foot's only vertex when it has no area, else its centroid offset
   * forward by the step-length share toward the upcoming foot's centroid plus
   * the exit offset, clamped to the exit bounds, then the inside offset,
   * projected onto the foot shrunk by the safe distance
   * (`computeExitCMPForSupportFoot` l.612-627, `computeExitCMP` l.658-718). The
   * toe placements (l.671-709) need a step after the upcoming one, which a last
   * step never has.
   *
   * @param foot The support foot.
   * @param parameters The parameters.
   * @returns The reader of the exit pivot toward the upcoming foot's centroid on
   *   the floor.
   */
  export function prepareExit(
    foot: IFoot,
    parameters: IParameters,
  ): (
    upcoming: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return preparePivots(foot, parameters).exit();
  }

  /** Share the sole geometry of a single-support step's two pivots. */
  export function prepareStep(foot: IFoot, parameters: IParameters): IPreparedStep {
    const pivots = preparePivots(foot, parameters);
    return { entry: pivots.entry(), exit: pivots.exit() };
  }

  /** Prepared entry pivot and the exit pivot toward a particular landing. */
  export interface IPreparedStep {
    entry: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
    exit(upcoming: AutoMovieEnginePhysicalIcpPlannerTools.IFloor):
      AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /**
   * A foot's support centroid on the floor (`computeFootstepCentroid`
   * l.505-511).
   *
   * @param foot The foot.
   * @returns Its centroid.
   */
  export function centroid(foot: IFoot): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return AutoMovieEnginePhysicalPlanarPolygon.prepareWorld(foot.frame)(
      AutoMovieEnginePhysicalPlanarPolygon.centroid(
        AutoMovieEnginePhysicalPlanarPolygon.hull(foot.polygon),
      ),
    );
  }

  /**
   * The final pivot between two feet (`computeFinalCMPBetweenSupportFeet`
   * l.766-797): with the chicken fraction clamped to [0, 1], up to 0.5 it moves
   * from the first foot's centroid to the centroid of both feet's joint hull,
   * beyond 0.5 on to the second foot's centroid.
   *
   * @param first The first foot.
   * @param parameters The parameters.
   * @returns The reader of the final pivot between it and the second foot.
   */
  export function prepareBetween(
    first: IFoot,
    parameters: IParameters,
  ): (second: IFoot) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    const a: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = centroid(first);
    const local: (
      point: AutoMovieEnginePhysicalPlanarPolygon.ILocalPoint,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
      AutoMovieEnginePhysicalPlanarPolygon.prepareLocal(first.frame);
    const world: (
      point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
      AutoMovieEnginePhysicalPlanarPolygon.prepareWorld(first.frame);
    const chicken: number = Math.min(Math.max(parameters.chicken, 0.0), 1.0);
    const early: boolean = chicken <= 0.5;
    const toMiddle: number = chicken * 2.0;
    const toSecond: number = (chicken - 0.5) * 2.0;
    return (second: IFoot): AutoMovieEnginePhysicalIcpPlannerTools.IFloor => {
      const b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = centroid(second);
      const fromSecond: (
        point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
      ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
        AutoMovieEnginePhysicalPlanarPolygon.prepareWorld(second.frame);

      // The joint hull in the first sole's frame, a rigid copy of the
      // reference's world hull.
      const joint: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalPlanarPolygon.hull([
        ...first.polygon,
        ...second.polygon.map(
          (p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
            local(fromSecond(p)),
        ),
      ]);
      const middle: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = world(
        AutoMovieEnginePhysicalPlanarPolygon.centroid(joint),
      );
      return early
        ? AutoMovieEnginePhysicalIcpPlannerTools.interpolate(
            a,
            middle,
            toMiddle,
          )
        : AutoMovieEnginePhysicalIcpPlannerTools.interpolate(
            middle,
            b,
            toSecond,
          );
    };
  }

  function preparePivots(foot: IFoot, parameters: IParameters): {
    entry(): AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
    exit(): IPreparedStep["exit"];
  } {
    const hull: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalPlanarPolygon.hull(
      foot.polygon,
    );
    const world: (
      point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
      AutoMovieEnginePhysicalPlanarPolygon.prepareWorld(foot.frame);
    const constrain = prepareConstrain(hull, parameters);
    function entry(): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
      return world(
        constrain(
          { x: 0, y: 0 },
          inside(foot.side, parameters.entryOffset),
          parameters.entryBounds,
        ),
      );
    }
    function exit(): IPreparedStep["exit"] {
      if (AutoMovieEnginePhysicalPlanarPolygon.area(hull) === 0.0) {
        const vertex = world(hull[0]!);
        return () => ({ ...vertex });
      }
      const local = AutoMovieEnginePhysicalPlanarPolygon.prepareLocal(
        foot.frame,
      );
      const offset = inside(foot.side, parameters.exitOffset);
      const bounds = parameters.exitBounds;
      return (upcoming) => world(constrain(local(upcoming), offset, bounds));
    }
    return { entry, exit };
  }
}

/*
 * A user offset with its inside part signed for the side
 * (`setSymmetricEntryCMPConstantOffsets` l.262-280: `negateIfLeftSide`).
 */
function inside(
  side: "left" | "right",
  offset: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
): AutoMovieEnginePhysicalPlanarPolygon.IPoint {
  return { x: offset.x, y: side === "left" ? -offset.y : offset.y };
}

/*
 * The pivot from the foot's centroid, the step-length share toward the
 * considered point and the offset, clamped forward, then projected onto the
 * foot shrunk by the safe distance, in the sole frame
 * (`constrainCMPAccordingToSupportPolygonAndUserOffsets` l.743-760).
 */
function prepareConstrain(
  hull: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  parameters: AutoMovieEnginePhysicalIcpPlannerCmps.IParameters,
): (
  consider: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  offset: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  bounds: IConstrainBounds,
) => AutoMovieEnginePhysicalPlanarPolygon.IPoint {
  const center: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalPlanarPolygon.centroid(
    hull,
  );
  const project: (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
    AutoMovieEnginePhysicalPlanarPolygon.prepareProject(
      AutoMovieEnginePhysicalPlanarPolygon.shrink(hull, parameters.safeDistance),
    );
  return (
    consider: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    offset: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    bounds: IConstrainBounds,
  ): AutoMovieEnginePhysicalPlanarPolygon.IPoint => {
    const forward: number = Math.min(
      Math.max(
        parameters.stepLengthFactor * (consider.x - center.x) + offset.x,
        bounds.min,
      ),
      bounds.max,
    );
    return project({ x: center.x + forward, y: center.y + offset.y });
  };
}

interface IConstrainBounds {
  min: number;
  max: number;
}
