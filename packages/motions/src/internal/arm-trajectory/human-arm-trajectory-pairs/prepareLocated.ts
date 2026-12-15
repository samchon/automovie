import {
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBoundedHumanArmShape, prepareHumanArmColliderPose } from "../../arm-shape/HumanArmShapes";
import { prepareHumanContactFreedomPoint } from "../../contact-freedom/prepareHumanContactFreedomPoint";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import type { ILocated as IHumanArmTrajectoryPairsLocated } from "./ILocated";
import type { ILocatedRotation } from "./ILocatedRotation";
import type { LocatedPlaced } from "./LocatedPlaced";
import { preparePad as humanArmTrajectoryPairsPreparePad } from "./preparePad";

/**
 * Prepare a site where an iterate puts it.
 *
 * A site that rides nothing keeps the base's place; otherwise the riding
 * segment's frame carries it by its arm's iterate.
 *
 * @param c The context.
 * @param a The arm whose site it is.
 * @returns The preparation by the waypoint and its site, whose reader gives
 *   the site as placed by a reader of the arms placed at that one waypoint.
 */
export function prepareLocated(
  c: IHumanArmTrajectoryModelContext,
  a: number,
): (
  k: number,
  site: IHumanArmTrajectoryModelSite,
) => (placed: LocatedPlaced) => IHumanArmTrajectoryPairsLocated {
  return (
    k: number,
    site: IHumanArmTrajectoryModelSite,
  ): ((placed: LocatedPlaced) => IHumanArmTrajectoryPairsLocated) => {
    const where: number = c.touched[a]![k]!;
    if (site.on === undefined) {
      const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
      const shape: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
      where < 0 ? undefined : frame.shapes[where];
      const height: number | undefined = c.siteHeights[a]![k];
    // A contact free to slide (`humanContactFreedomPoint`) is read against
    // its site moved with the hand: every reader of the site's place reads
    // it here, the miss's finite differences included.
      const slides: boolean =
      (site.freedom?.type === "sphere" && site.freedom.round !== undefined) ||
      (site.freedom?.type === "cylinder" && site.freedom.slide !== undefined);
      const normal: IAutoMovieVector3 | undefined = c.normals[a]![k];
      const distance: AutoMovieCorePhysics.SegmentDistance | undefined =
      shape === undefined
        ? undefined
        : AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape.shape)(
            shape.pose,
          );
      const normalOf =
      shape === undefined
        ? undefined
        : AutoMovieCorePhysics.preparePhysicalShapeNormal(shape.shape)(
            shape.pose,
          );
      const fixed: IHumanArmTrajectoryPairsLocated = {
        point: site.point,
        ...(normal === undefined ? {} : { normal }),
        ...(site.rotation === undefined ? {} : { rotation: site.rotation }),
        ...(shape === undefined ? {} : { shape }),
        ...(height === undefined ? {} : { height }),
        gap: (p: IAutoMovieVector3): number =>
          distance === undefined ? 0 : distance(p, p),
        normalAt: (p: IAutoMovieVector3): IAutoMovieVector3 =>
          normalOf === undefined ? normal! : normalOf(p, normal!),
      };
      if (!slides) return (): IHumanArmTrajectoryPairsLocated => fixed;
      const point: ReturnType<typeof prepareHumanContactFreedomPoint> =
        prepareHumanContactFreedomPoint(site.point, site.rotation, site.freedom);
      const padOf: ReturnType<typeof humanArmTrajectoryPairsPreparePad> =
        humanArmTrajectoryPairsPreparePad(site.contact);
      return (placed: LocatedPlaced): IHumanArmTrajectoryPairsLocated => {
        const own: IAutoMovieMotionHumanArmGeometry.IPlaced = placed(a);
        const pad: IAutoMovieVector3 = padOf(own);
        return { ...fixed, point: point(pad, own.hand), pad };
      };
    }
    const on: NonNullable<IHumanArmTrajectoryModelSite["on"]> = site.on;
    const shapeAt: ReturnType<typeof prepareRiddenShape> =
      on.normal === undefined || where < 0
        ? undefined
        : prepareRiddenShape(c.frames[on.arm]![k]!, where);
    return (placed: LocatedPlaced): IHumanArmTrajectoryPairsLocated => {
      const theirs: IAutoMovieMotionHumanArmGeometry.IPlaced = placed(on.arm);
      const [origin, turn]: [IAutoMovieVector3, IAutoMovieQuaternion] =
    on.owner === "upper"
      ? [theirs.shoulder, theirs.upper]
      : on.owner === "lower"
        ? [theirs.elbow, theirs.lower]
        : [theirs.wrist, theirs.hand];
      const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        origin,
        AutoMovieCoreQuaternion.rotateVector(turn, on.point),
      );
      const rotation: ILocatedRotation =
    on.rotation === undefined
      ? {}
      : { rotation: AutoMovieCoreQuaternion.multiply(turn, on.rotation) };
  // A grip on an object both hands hold touches no surface of the other
  // arm: the contact is held to the point on every axis, a closed chain.
      if (on.normal === undefined)
    return {
      point,
      ...rotation,
      gap: (): number => 0,
      normalAt: (): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 }),
      on: { arm: on.arm, owner: on.owner, origin },
    };
      const shape: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
        shapeAt?.(theirs);
      const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        turn,
        on.normal,
      );
      const distance: AutoMovieCorePhysics.SegmentDistance | undefined =
    shape === undefined
      ? undefined
      : AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape.shape)(
          shape.pose,
        );
      const normalOf =
    shape === undefined
      ? undefined
      : AutoMovieCorePhysics.preparePhysicalShapeNormal(shape.shape)(
          shape.pose,
        );
      return {
        point,
        normal,
        ...rotation,
        ...(shape === undefined ? {} : { shape }),
        gap: (p: IAutoMovieVector3): number =>
          distance === undefined ? 0 : distance(p, p),
        normalAt: (p: IAutoMovieVector3): IAutoMovieVector3 =>
          normalOf === undefined ? normal : normalOf(p, normal),
        on: { arm: on.arm, owner: on.owner, origin },
      };
    };
  };
}

/** The touched index follows the flattened collider order, including empty parts. */
function prepareRiddenShape(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  index: number,
): ((placed: IAutoMovieMotionHumanArmGeometry.IPlaced) => IAutoMovieMotionHumanArmGeometry.IShape) | undefined {
  for (const collider of frame.colliders) {
    if (index < collider.shapes.length) {
      const pose: ReturnType<typeof prepareHumanArmColliderPose> = prepareHumanArmColliderPose(collider);
      const bound: ReturnType<typeof prepareBoundedHumanArmShape> =
        prepareBoundedHumanArmShape(collider.bone, collider.part, collider.shapes[index]!);
      return (placed: IAutoMovieMotionHumanArmGeometry.IPlaced): IAutoMovieMotionHumanArmGeometry.IShape =>
        bound(pose(placed));
    }
    index -= collider.shapes.length;
  }
  return undefined;
}
