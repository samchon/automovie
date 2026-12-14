import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";
import {
  prepareHumanArmColliderReaders,
  prepareReachableHumanArmShapes,
} from "../../arm-shape/HumanArmShapes";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import { HUMAN_ARM_TRAJECTORY_REACH } from "./HUMAN_ARM_TRAJECTORY_REACH";
import type { IHumanArmTrajectoryContextProblem } from "./IHumanArmTrajectoryContextProblem";
import type { IHumanArmTrajectoryWaypoint } from "./IHumanArmTrajectoryWaypoint";

/**
 * A waypoint's record, built: the arm resting there placed (`resting`) and its
 * colliders, and each site's touched collider and outward normal, the collider
 * nearest the site's point when the point lies on it, among the riding arm's
 * own segment's for a site that rides an arm.
 * Parameter problem: The trajectory's problem.
 * Parameter setups: Each arm's setup.
 * Returns: The reader of the record, at each arm resting at the waypoint,
 * coordinates (the rest arm, or at a fixed last waypoint the arm the action
 * leaves to), each arm's frame there and each arm's site there, on the hold.
 */
export function prepareHumanArmTrajectoryWaypoint(
  problem: IHumanArmTrajectoryContextProblem,
  setups: readonly IAutoMovieMotionHumanArmGeometry.ISetup[],
): (
  resting: readonly (readonly number[])[],
  frames: IAutoMovieMotionHumanArmGeometry.IFrame[],
  sites: (IHumanArmTrajectoryModelSite | undefined)[],
  reused?: Pick<IHumanArmTrajectoryWaypoint, "placed" | "colliders" | "reachable">,
) => IHumanArmTrajectoryWaypoint {
  const places: readonly ReturnType<typeof preparePlaceHumanArm>[] =
    setups.map(
      (
        setup: IAutoMovieMotionHumanArmGeometry.ISetup,
      ): ReturnType<typeof preparePlaceHumanArm> => preparePlaceHumanArm(setup),
    );
  return (
    resting: readonly (readonly number[])[],
    frames: IAutoMovieMotionHumanArmGeometry.IFrame[],
    sites: (IHumanArmTrajectoryModelSite | undefined)[],
    reused?: Pick<IHumanArmTrajectoryWaypoint, "placed" | "colliders" | "reachable">,
  ): IHumanArmTrajectoryWaypoint => {
    const placed: IAutoMovieMotionHumanArmGeometry.IPlaced[] =
      reused?.placed ??
      setups.map(
        (
          _: IAutoMovieMotionHumanArmGeometry.ISetup,
          a: number,
        ): IAutoMovieMotionHumanArmGeometry.IPlaced =>
          places[a]!(frames[a]!)(resting[a]!),
      );
    const colliders: IAutoMovieMotionHumanArmGeometry.IShape[][] =
      reused?.colliders ??
      frames.map(
        (
          frame: IAutoMovieMotionHumanArmGeometry.IFrame,
          a: number,
        ): IAutoMovieMotionHumanArmGeometry.IShape[] =>
          prepareHumanArmColliderReaders(frame)(placed[a]!),
      );
    const reachable: number[][] =
      reused?.reachable ??
      frames.map(
        (frame: IAutoMovieMotionHumanArmGeometry.IFrame, a: number): number[] =>
          prepareReachableHumanArmShapes(frame, HUMAN_ARM_TRAJECTORY_REACH)(
            placed[a]!,
          ),
      );
    const touches: ITouch[] = sites.map(
      (site: IHumanArmTrajectoryModelSite | undefined, a: number): ITouch => {
        // A grip on a held object touches no surface of the body: it is held to
        // its point on every axis, so it has no touched collider.
        if (site === undefined || problem.arms[a]!.grasp !== undefined)
          return UNTOUCHED;
        const on: IHumanArmTrajectoryModelSite["on"] = site.on;
        const candidates: IAutoMovieMotionHumanArmGeometry.IShape[] =
          on === undefined ? frames[a]!.shapes : colliders[on.arm]!;
        const owners: HumanArmSegment[] =
          on === undefined
            ? []
            : frames[on.arm]!.colliders.flatMap(
                (
                  col: IAutoMovieMotionHumanArmGeometry.IFrame["colliders"][number],
                ): HumanArmSegment[] =>
                  col.shapes.map((): HumanArmSegment => col.owner),
              );
        let best: number = -1;
        let least: number = Infinity;
        const px: number = site.point.x;
        const py: number = site.point.y;
        const pz: number = site.point.z;
        for (let i: number = 0; i < candidates.length; ++i) {
          if (on !== undefined && owners[i] !== on.owner) continue;
          const shape: IAutoMovieMotionHumanArmGeometry.IShape = candidates[i]!;
          // O(1) bounding-sphere reject before exact convex distance query.
          const cutoff: number = Math.min(least, AutoMovieEngineFilmTolerance.SELF);
          const dx: number = px - shape.centre.x;
          const dy: number = py - shape.centre.y;
          const dz: number = pz - shape.centre.z;
          const limit: number = shape.radius + cutoff;
          if (limit >= 0 && dx * dx + dy * dy + dz * dz > limit * limit) continue;
          const d: number = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
            shape.shape,
          )(shape.pose)(site.point, site.point);
          if (d < least) {
            least = d;
            best = i;
          }
        }

        // A site touches the collider its point lies on, within the depth a
        // pressed skin gives (`AutoMovieEngineFilmTolerance.SELF`); a site
        // in free space, however near a collider, touches none.
        if (best < 0 || least > AutoMovieEngineFilmTolerance.SELF)
          return UNTOUCHED;
        const s: IAutoMovieMotionHumanArmGeometry.IShape = candidates[best]!;
        return {
          touched: best,
          height: on === undefined ? least : undefined,
          normal: AutoMovieEnginePhysics.preparePhysicalShapeNormal(s.shape)(
            s.pose,
          )(
            site.point,
            AutoMovieEngineVector3.normalize(
              AutoMovieEngineVector3.subtract(site.point, s.centre),
            ),
          ),
        };
      },
    );
    return {
      frames,
      sites,
      placed,
      colliders,
      touched: touches.map((touch: ITouch): number => touch.touched),
      heights: touches.map((touch: ITouch): number | undefined => touch.height),
      normals: touches.map(
        (touch: ITouch): IAutoMovieVector3 | undefined => touch.normal,
      ),
      reachable,
    };
  };
}

/**
 * What a site touches: the collider's index, -1 for none, the site's height
 * over it where the site rides no arm, and its outward normal there.
 */
interface ITouch {
  touched: number;
  height: number | undefined;
  normal: IAutoMovieVector3 | undefined;
}

const UNTOUCHED: ITouch = {
  touched: -1,
  height: undefined,
  normal: undefined,
};
