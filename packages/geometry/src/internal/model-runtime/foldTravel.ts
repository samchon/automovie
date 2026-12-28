import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion";
import { cross } from "../vectors/vector3/cross";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";

/**
 * The way to which a joint gives in as the chain through it folds, or null where the site lies
 * on its axis and shows no side.
 *
 * A turn of the sign `s` about the axis `a` moves the site, which lies along `l` from the
 * joint, by `s * (a x l)`. The joint itself gives in to the other side.
 *
 * @param joint The joint at rest, in the frame of the model.
 * @param axis Its axis in its own frame.
 * @param tip The site at rest, in the frame of the model.
 * @param direction The sense of its turn as the chain folds.
 * @param into Turns a way of the model into the frame that the answer is told in.
 */
export function foldTravel(
  joint: IAutoMovieTransform,
  axis: IAutoMovieVector3,
  tip: IAutoMovieVector3,
  direction: 1 | -1,
  into: IAutoMovieQuaternion,
): IAutoMovieVector3 | null {
  const across: IAutoMovieVector3 = cross(
    rotateVector(joint.rotation, axis),
    subtract(tip, joint.translation),
  );
  if (length(across) === 0) return null;
  return rotateVector(into, normalize(scale(across, 0 - direction)));
}
