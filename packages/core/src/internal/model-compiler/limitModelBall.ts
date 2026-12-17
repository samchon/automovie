import type {
  IAutoMovieAngleRange,
  IAutoMovieModelJointLimit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { solveCirclePoint } from "../rotation/rotationOperations/solveCirclePoint";
import { UP } from "../vectors/vector3/UP";
import { cross } from "../vectors/vector3/cross";
import { normalize } from "../vectors/vector3/normalize";

/**
 * A measured flexion as offsets from the model's rest, degrees.
 *
 * A range about another rest moves by the turn between the two rests: MuJoCo
 * `da8449a12f` turns a joint by `qpos - qpos0`
 * (`src/engine/engine_core_smooth.c`, `mj_kinematics`). A turn between two
 * bones is that of {@link solveCirclePoint}.
 *
 * @param lateral The direction the joint flexes about, of any length.
 * @param bone The bone's direction at rest in the model.
 * @param parent The direction of the bone of the ball joint it rides, or `null`
 *   when it rides none.
 * @throws {Error} If `lateral` is not level, or the limit is read against a bone
 *   above and there is none.
 */
export function limitModelBall(
  limit: Readonly<IAutoMovieModelJointLimit>,
  lateral: IAutoMovieVector3,
  bone: IAutoMovieVector3,
  parent: IAutoMovieVector3 | null,
): IAutoMovieAngleRange {
  if (lateral.y !== 0)
    throw new Error("its measured limit is read from the side, so its lateral direction must be level");
  const axis: IAutoMovieVector3 = normalize(lateral);
  const front: IAutoMovieVector3 = cross(axis, UP);
  const turn = (from: IAutoMovieVector3, to: IAutoMovieVector3): number =>
    (solveCirclePoint(from, to, axis) * 180) / Math.PI;
  function above(): IAutoMovieVector3 {
    if (parent === null)
      throw new Error("its limit is read against the bone above, and it rides no ball joint");
    return parent;
  }
  function read(
    direction: IAutoMovieModelJointLimit.IDirection,
  ): IAutoMovieVector3 {
    const { ahead, down } =
      typeof direction === "number"
        ? {
            ahead: Math.sin((direction * Math.PI) / 180),
            down: Math.cos((direction * Math.PI) / 180),
          }
        : direction;
    return { x: ahead * front.x, y: -down, z: ahead * front.z };
  }

  if (limit.type === "rig") {
    const { range, bone: own, parent: upper } = limit;
    const offset: number =
      upper === undefined
        ? turn(bone, read(own))
        : turn(read(upper), read(own)) - turn(above(), bone);
    return open(range.min + offset, range.max + offset);
  }
  const { side, flexion, extension } = limit;
  // Positive flexion closes a caudal angle and opens a cranial one.
  const straight: number = turn(above(), bone);
  return side === "caudal"
    ? open(
        extension === undefined ? -180 : 180 - straight - extension,
        180 - straight - flexion,
      )
    : open(
        flexion - 180 - straight,
        extension === undefined ? 180 : extension - 180 - straight,
      );
}

/** A range within the circle, whose sides that end before the rest are open. */
function open(minimum: number, maximum: number): IAutoMovieAngleRange {
  return {
    min: minimum > 0 ? -180 : Math.max(-180, minimum),
    max: maximum < 0 ? 180 : Math.min(180, maximum),
  };
}
