import type { IAutoMovieHumanPose } from "@automovie/interface";

import type { HumanRigControlsCompiledChannel } from "./HumanRigControlsCompiledChannel";

/**
 * Read clinical neutral for an omitted control. The pose is walked by its
 * compiled path; the pose type fixes every reached region as an object and
 * every reached channel as a number, and only optional ones may be absent.
 */
export function humanRigControlsScalar(
  pose: IAutoMovieHumanPose,
  row: HumanRigControlsCompiledChannel,
): number {
  let value: unknown = pose;
  for (const part of row.parts) {
    if (value === undefined) return 0;
    value = Reflect.get(value as object, part);
  }
  if (value === undefined) return 0;
  return value as number;
}
