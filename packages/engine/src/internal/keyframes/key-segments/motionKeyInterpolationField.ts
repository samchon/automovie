import type { Axis } from "./Axis";
import type { IMotionKeySourcePaths } from "./IMotionKeySourcePaths";

/** Name a field of a key's interpolation, with the vector axis it belongs to. */
export function motionKeyInterpolationField(
  paths: IMotionKeySourcePaths,
  axis: Axis | undefined,
  key: number,
  field: string,
): string {
  return `${paths.interpolation(key)}.${field}${axis === undefined ? "" : "." + axis}`;
}
