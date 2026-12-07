import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IQuadrupedBar } from "./IQuadrupedBar";
import type { IQuadrupedJointsBar } from "./IQuadrupedJointsBar";
import { readQuadrupedBar } from "./readQuadrupedBar";

/**
 * Admit the positive primitive and root-local unit rigid frame before
 * decoding either endpoint.
 */
export function admitQuadrupedJoints(
  part: IAutoMovieModelPart,
): IQuadrupedJointsBar {
  if (
    part.geometry.type !== "primitive" ||
    (part.geometry.shape.type !== "cylinder" &&
      part.geometry.shape.type !== "capsule") ||
    part.transform === null ||
    part.attachedBone !== null
  )
    throw new RangeError(
      `Quadruped ${part.id} must be an actual root-local transformed rigid bar`,
    );
  const shape: typeof part.geometry.shape = part.geometry.shape;
  const frame: IAutoMovieTransform = part.transform;
  if (
    shape.height <= 0 ||
    shape.radius <= 0 ||
    frame.scale.x !== 1 ||
    frame.scale.y !== 1 ||
    frame.scale.z !== 1
  )
    throw new RangeError(
      `Quadruped ${part.id} requires positive dimensions and a unit-scale transform`,
    );
  const norm: number = Math.hypot(
    frame.rotation.x,
    frame.rotation.y,
    frame.rotation.z,
    frame.rotation.w,
  );
  if (Math.abs(norm - 1) > 64 * Number.EPSILON)
    throw new RangeError(`Quadruped ${part.id} requires a unit quaternion`);
  const { from, to }: IQuadrupedBar = readQuadrupedBar(part);
  const length: number = Math.hypot(
    to.x - from.x,
    to.y - from.y,
    to.z - from.z,
  );
  if (length <= 0)
    throw new RangeError(`Quadruped ${part.id} axis has no length`);
  return {
    height: shape.height,
    from,
    to,
    frame: {
      translation: { ...frame.translation },
      rotation: { ...frame.rotation },
      scale: { ...frame.scale },
    },
  };
}
