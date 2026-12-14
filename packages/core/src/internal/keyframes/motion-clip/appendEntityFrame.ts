import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { ITransformKeys } from "./ITransformKeys";

export function appendEntityFrame(
  keys: ITransformKeys,
  frame: IAutoMovieRigidTransform,
): void {
  const { position, rotation } = frame;
  keys.positions.push(position.x, position.y, position.z);
  keys.rotations.push(rotation.x, rotation.y, rotation.z, rotation.w);
}
