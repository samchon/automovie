import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieMotionHumanJacobian,
} from "@automovie/interface";

import { UNBOUNDED } from "./UNBOUNDED";

/**
 * A variable's range: unbounded for the root, the table's for a joint, null
 * for an axis the table locks.
 */
export function range(
  v: IAutoMovieMotionHumanJacobian.IVariable,
): Readonly<IAutoMovieAngleRange> | null {
  if (v.kind !== "angle") return UNBOUNDED;
  const joint: (typeof AutoMovieEngineDefaultHumanoidRom)[AutoMovieHumanoidBone] =
    AutoMovieEngineDefaultHumanoidRom[v.bone];
  const span: IAutoMovieAngleRange | null | undefined =
    joint === undefined
      ? null
      : v.axis === 0
        ? joint.flexion
        : v.axis === 1
          ? joint.abduction
          : joint.twist;
  return span ?? null;
}
