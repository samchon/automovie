import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanArmOvershootRoom } from "./IHumanArmOvershootRoom";
import type { IHumanArmOvershootRoomShape } from "./IHumanArmOvershootRoomShape";
import { prepareHumanShapeFraming } from "../../pose-clearance/prepareHumanShapeFraming";

/**
 * The room of a reading's colliders, read by every candidate: the chest, its
 * outward axis, whether the other arm is present and every shape framed
 * (`prepareHumanShapeFraming`). The others' and the rests' shapes are framed once; a
 * trunk list gives the rest.
 * Parameter others: Another body's colliders the wrist has no goal on.
 * Parameter rests: Another body's colliders the goal lays the hand on.
 * Parameter side: The arm.
 * Returns: The reader of the room at the trunk's colliders.
 */
export function prepareHumanArmOvershootRoom(
  others: readonly IAutoMovieMotionHumanColliders.IFramed[],
  rests: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  side: AutoMovieHumanSide,
): (
  shapes: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) => IHumanArmOvershootRoom {
  const otherUpper: AutoMovieHumanoidBone =
    side === "left" ? "rightUpperArm" : "leftUpperArm";
  const otherLower: AutoMovieHumanoidBone =
    side === "left" ? "rightLowerArm" : "leftLowerArm";
  const out: IAutoMovieVector3 = { x: side === "left" ? 1 : -1, y: 0, z: 0 };
  const beside: IHumanArmOvershootRoomShape[] = [
    ...framed(others, true, false),
    ...framed(rests, true, true),
  ];
  return (
    shapes: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): IHumanArmOvershootRoom => {
    // One pass over the list: the upper chest, else the chest, the first of
    // each, and whether the other arm is among them.
    let upperChest: IAutoMovieMotionHumanColliders.IPlaced | undefined;
    let lowerChest: IAutoMovieMotionHumanColliders.IPlaced | undefined;
    let present: boolean = false;
    for (const shape of shapes) {
      if (shape.bone === "upperChest") upperChest ??= shape;
      else if (shape.bone === "chest") lowerChest ??= shape;
      else if (shape.bone === otherUpper || shape.bone === otherLower)
        present = true;
    }
    const chest: IAutoMovieMotionHumanColliders.IPlaced | undefined =
      upperChest ?? lowerChest;
    return {
      chest,
      out:
        chest === undefined
          ? { x: 0, y: 0, z: 0 }
          : AutoMovieEngineQuaternion.rotateVector(chest.pose.rotation, out),
      present,
      shapes: [...framed(shapes, false, false), ...beside],
    };
  };
}

/**
 * A list's shapes framed, in its order.
 */
function framed(
  segments: readonly IAutoMovieMotionHumanColliders.IFramed[],
  free: boolean,
  rest: boolean,
): IHumanArmOvershootRoomShape[] {
  return segments.flatMap(
    (
      segment: IAutoMovieMotionHumanColliders.IFramed,
    ): IHumanArmOvershootRoomShape[] =>
      segment.shapes.map(
        (
          shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
        ): IHumanArmOvershootRoomShape => ({
          pose: segment.pose,
          shape,
          free,
          rest,
          framed: prepareHumanShapeFraming(shape)(segment.pose),
        }),
      ),
  );
}
