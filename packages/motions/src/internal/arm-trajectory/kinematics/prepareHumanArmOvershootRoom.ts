import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanArmOvershootRoom } from "./IHumanArmOvershootRoom";
import type { IHumanArmOvershootRoomShape } from "./IHumanArmOvershootRoomShape";
import type { prepareHumanArmObstacleShapes } from "./prepareHumanArmObstacleShapes";
import { prepareObstacleShape } from "./prepareObstacleShape";

/**
 * The room of a reading's colliders, read by every candidate: the chest, its
 * outward axis, whether the other arm is present and every shape framed
 * (`prepareHumanShapeFraming`). The others' and the rests' shapes are framed once; a
 * trunk list gives the rest.
 * Parameter others: Another body's colliders the wrist has no goal on.
 * Parameter rests: Another body's colliders the goal lays the hand on.
 * Parameter side: The arm.
 * Parameter readers: Shape-local readers of the fixed body profile.
 * Returns: The reader of the room at the trunk's colliders.
 */
export function prepareHumanArmOvershootRoom(
  others: readonly IAutoMovieMotionHumanColliders.IFramed[],
  rests: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  side: AutoMovieHumanSide,
  readers?: ReturnType<typeof prepareHumanArmObstacleShapes>,
): (
  shapes: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) => IHumanArmOvershootRoom {
  const otherUpper: AutoMovieHumanoidBone =
    side === "left" ? "rightUpperArm" : "leftUpperArm";
  const otherLower: AutoMovieHumanoidBone =
    side === "left" ? "rightLowerArm" : "leftLowerArm";
  const out: IAutoMovieVector3 = { x: side === "left" ? 1 : -1, y: 0, z: 0 };
  const beside: IHumanArmOvershootRoomShape[] = [
    ...framed(others, true, false, readers),
    ...framed(rests, true, true, readers),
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
          : AutoMovieCoreQuaternion.rotateVector(chest.pose.rotation, out),
      present,
      shapes: [...framed(shapes, false, false, readers), ...beside],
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
  readers?: ReturnType<typeof prepareHumanArmObstacleShapes>,
): IHumanArmOvershootRoomShape[] {
  const out: IHumanArmOvershootRoomShape[] = [];
  for (let i: number = 0; i < segments.length; ++i) {
    const segment: IAutoMovieMotionHumanColliders.IFramed = segments[i]!;
    const pose: IAutoMovieMotionHumanColliders.IFramed["pose"] = segment.pose;
    const shapes: IAutoMovieMotionHumanColliders.IFramed["shapes"] = segment.shapes;
    for (let j: number = 0; j < shapes.length; ++j) {
      const shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number] = shapes[j]!;
      const model: ReturnType<typeof prepareObstacleShape> =
        readers?.get(shape) ?? prepareObstacleShape(shape);
      let bound: ReturnType<typeof model.distance> | undefined;
      out.push({
        pose,
        shape,
        free,
        rest,
        framed: model.frame(pose),
        distance: (
          a: IAutoMovieVector3,
          b: IAutoMovieVector3,
          taper?: readonly [number, number],
        ): number =>
          (bound ??= model.distance(pose))(a, b, taper),
      });
    }
  }
  return out;
}
