import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareBoundedHumanArmShape,
  prepareHumanArmColliderReaders,
} from "../../arm-shape/HumanArmShapes";
import {
  HUMAN_ARM_TRAJECTORY_TOLERANCE,
} from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import type { ILocated as IHumanArmTrajectoryPairsLocated } from "../human-arm-trajectory-pairs/ILocated";
import { prepareHeld as humanArmTrajectoryPairsPrepareHeld } from "../human-arm-trajectory-pairs/prepareHeld";
import { preparePad as humanArmTrajectoryPairsPreparePad } from "../human-arm-trajectory-pairs/preparePad";
import type {
  IHumanArmTrajectoryLimitsRead,
} from "./IHumanArmTrajectoryLimitsRead";

/**
 * Read each limited point on the actual hand and the site's asked frame.
 * Parameter site: The task and its effector-local point limits.
 * Parameter frame: The posed material colliders of the arm and digits.
 * Returns: The reader of the points' geometric readings, none for a task
 * without limits, at the site's current world frame, including its moving
 * parent, and the actual hand.
 * When limits name no asked rotation.
 */
export function prepareHumanArmTrajectoryLimits(
  site: IHumanArmTrajectoryModelSite,
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): (
  at: IHumanArmTrajectoryPairsLocated,
  own: IAutoMovieMotionHumanArmGeometry.IPlaced,
) => IHumanArmTrajectoryLimitsRead[] {
  const skin: ReturnType<typeof prepareSkin> | undefined =
    site.skinDistance === undefined
      ? undefined
      : prepareSkin(frame, site.skinDistance);
  const held: ReturnType<typeof humanArmTrajectoryPairsPrepareHeld> =
    humanArmTrajectoryPairsPrepareHeld(site);
  const limits: readonly ILimit[] | undefined = site.limits?.map(
    (
      limit: NonNullable<IHumanArmTrajectoryModelSite["limits"]>[number],
    ): ILimit => ({
      contact: limit.contact,
      pad: humanArmTrajectoryPairsPreparePad(limit.contact),
      offset: AutoMovieEngineVector3.subtract(limit.contact, site.contact),
      allowance: Math.max(
        0,
        1000 * limit.bound - HUMAN_ARM_TRAJECTORY_TOLERANCE,
      ),
    }),
  );
  return (
    at: IHumanArmTrajectoryPairsLocated,
    own: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ): IHumanArmTrajectoryLimitsRead[] => {
    const material: IHumanArmTrajectoryLimitsRead[] =
      skin === undefined ? [] : [skin(own, at.point)];
    if (limits === undefined) return material;
    // The asked rotation turned with the hand about the site's free axis
    // (`HumanArmTrajectoryPairs.prepareHeld`): points along the axis keep their places, as they do under
    // that turn.
    const rotation: IAutoMovieQuaternion | undefined = held(at, own.hand);
    if (rotation === undefined)
      throw new Error("Task point limits require an asked effector rotation");
    return material.concat(
      limits.map((limit: ILimit): IHumanArmTrajectoryLimitsRead => {
        const contact: IAutoMovieVector3 = limit.pad(own);
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          at.point,
          AutoMovieEngineQuaternion.rotateVector(rotation, limit.offset),
        );
        return {
          contact,
          point,
          distance:
            1000 *
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(contact, point),
            ),
          allowance: limit.allowance,
        };
      }),
    );
  };
}

/**
 * A limited point of the effector.
 */
interface ILimit {
  /**
   * The point in the effector's frame.
   */
  contact: IAutoMovieVector3;

  /**
   * Its point on an arm placed.
   */
  pad: ReturnType<typeof humanArmTrajectoryPairsPreparePad>;

  /**
   * The point from the site's contact, in that frame.
   */
  offset: IAutoMovieVector3;

  /**
   * How far it may stand off its place, millimetres.
   */
  allowance: number;
}

/**
 * The closest material point of the union of hand and digit solids to the
 * requested site.
 */
function prepareSkin(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  bound: number,
): (
  own: IAutoMovieMotionHumanArmGeometry.IPlaced,
  point: IAutoMovieVector3,
) => IHumanArmTrajectoryLimitsRead {
  // The hand's and the digits' colliders alone, placed with the arm.
  const colliders = prepareHumanArmColliderReaders(
    {
      ...frame,
      colliders: frame.colliders.filter(
        (
          collider: IAutoMovieMotionHumanArmGeometry.IFrameCollider,
        ): boolean => collider.owner === "hand",
      ),
    },
    (collider, shape) => {
      const bounded = prepareBoundedHumanArmShape(
        collider.bone,
        collider.part,
        shape,
      );
      const nearest = prepareNearest(shape);
      return (pose) => ({ ...bounded(pose), nearest });
    },
  );
  const allowance: number = Math.max(
    0,
    1000 * bound - HUMAN_ARM_TRAJECTORY_TOLERANCE,
  );
  return (
    own: IAutoMovieMotionHumanArmGeometry.IPlaced,
    point: IAutoMovieVector3,
  ): IHumanArmTrajectoryLimitsRead => {
    let nearest: IAutoMoviePhysicalShapeNearest.IResult | undefined;
    for (const placed of colliders(own)) {
      if (
        nearest !== undefined &&
        AutoMovieEngineVector3.distance(placed.centre, point) - placed.radius >
          nearest.distance
      )
        continue;
      const read: IAutoMoviePhysicalShapeNearest.IResult = placed.nearest(
        placed.pose,
        point,
        point,
      );
      if (nearest === undefined || read.distance < nearest.distance)
        nearest = read;
    }
    if (nearest === undefined)
      throw new Error("A material hand contact requires a hand collider");
    return {
      contact: nearest.point,
      point,
      distance: 1000 * Math.abs(nearest.distance),
      allowance,
    };
  };
}

function prepareNearest(
  shape: Parameters<typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest>[0],
): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest> {
  try {
    return AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
