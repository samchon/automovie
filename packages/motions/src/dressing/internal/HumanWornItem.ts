import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { alignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";

/*
 * The hand targets that carry a wearable along a planned path of its own frame:
 * the hand that holds it, placed so the held item lands on the frame, and a
 * second hand closed on one of the item's handles there.
 *
 * A held item is rigid in its hand's grip frame (`motionHumanHeld`:
 * its origin from the grip socket in the hand bone's axes, its rotation from
 * the hand bone's), so the item's world frame fixes the hand's: the hand's
 * rotation is the item's times the inverse of the held rotation, and the grip
 * socket lies the held offset, so turned, short of the item's origin. A second
 * hand grasps a handle with its palm into the item against the handle's `+Y`
 * and its fingers' forward along the handle's `+X`, as `HumanHand.reach` lays a
 * grasp.
 */
export namespace HumanWornItem {
  /*
   * The world point of an item-local point on an item frame.
   * Parameter frame: The item's world frame.
   * Parameter local: The point in the item's frame, metres.
   * Returns: The world point, metres.
   */
  export function point(
    frame: IAutoMovieRigidTransform,
    local: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, local),
    );
  }

  /*
   * The target of the hand that holds the item, for the item on a frame.
   * Parameter body: The body.
   * Parameter side: The holding hand.
   * Parameter held: The item in that hand's grip frame.
   * Parameter frame: The item's world frame asked.
   * Parameter bend: The elbow's bend hint, world metres.
   * Returns: The grip socket's target and the hand's rotation.
   */
  export function holding(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    held: IAutoMovieMotionHumanHeld.IHeld,
    frame: IAutoMovieRigidTransform,
    bend: IAutoMovieVector3,
  ): IAutoMovieMotionHumanArmTarget.ITarget {
    return heldAt(
      frame,
      held.frame.position,
      AutoMovieEngineQuaternion.inverse(held.frame.rotation),
      HumanHand.offset(body, side, "grip").point,
      bend,
    );
  }

  /* Bind the grip and bend once for a held item's moving path. */
  export function prepareHolding(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    held: IAutoMovieMotionHumanHeld.IHeld,
    bend: IAutoMovieVector3,
  ): ReadGrip {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      held.frame.rotation,
    );
    const offset: IAutoMovieVector3 = HumanHand.offset(
      body,
      side,
      "grip",
    ).point;
    return (
      frame: IAutoMovieRigidTransform,
    ): IAutoMovieMotionHumanArmTarget.ITarget =>
      heldAt(frame, held.frame.position, inverse, offset, bend);
  }

  /*
   * Bind a handle and the fixed grip basis. Read the palm and finger directions
   * from the actual item frame at each sample.
   */
  export function prepareGrasping(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    handle: IAutoMovieAffordance,
    bend: IAutoMovieVector3,
  ): ReadGrip {
    const rest: ReturnType<typeof HumanHand.offset> = HumanHand.offset(
      body,
      side,
      "grip",
    );
    const align: ReturnType<typeof alignHumanHandSurface.prepare> =
      alignHumanHandSurface.prepare(rest);
    return (
      frame: IAutoMovieRigidTransform,
    ): IAutoMovieMotionHumanArmTarget.ITarget => {
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        frame.rotation,
        handle.frame.rotation,
      );
      return {
        surface: "grip",
        shape: "relaxed",
        point: point(frame, handle.frame.translation),
        rotation: align({
          normal: AutoMovieEngineVector3.scale(
            AutoMovieEngineQuaternion.rotateVector(turn, { x: 0, y: 1, z: 0 }),
            -1,
          ),
          forward: AutoMovieEngineQuaternion.rotateVector(turn, {
            x: 1,
            y: 0,
            z: 0,
          }),
        }),
        bend,
        offset: rest.point,
      };
    };
  }
}

type ReadGrip = (
  frame: IAutoMovieRigidTransform,
) => IAutoMovieMotionHumanArmTarget.ITarget;

function heldAt(
  frame: IAutoMovieRigidTransform,
  position: IAutoMovieVector3,
  inverse: IAutoMovieQuaternion,
  offset: IAutoMovieVector3,
  bend: IAutoMovieVector3,
): IAutoMovieMotionHumanArmTarget.ITarget {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(frame.rotation, inverse),
  );
  return {
    surface: "grip",
    shape: "relaxed",
    point: AutoMovieEngineVector3.subtract(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(rotation, position),
    ),
    rotation,
    bend,
    offset,
  };
}
