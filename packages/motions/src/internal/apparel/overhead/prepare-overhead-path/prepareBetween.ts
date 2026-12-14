import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IKey } from "./IKey";
import { prepareAligned } from "./prepareAligned";
import { preparePivot } from "./preparePivot";

/**
 * The same uniform motion is used by the certificate and the path.
 */
export function prepareBetween(
  a: IKey,
  b: IKey,
): (u: number) => IAutoMovieRigidTransform {
  const pivotOf: ReturnType<typeof preparePivot> = preparePivot(a.pivot);
  const aligned: ReturnType<typeof prepareAligned> = prepareAligned(a.pivot);
  const from: IAutoMovieVector3 = pivotOf(a.frame);
  const to: IAutoMovieVector3 = pivotOf(b.frame);
  const turn: (u: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareSlerp(a.frame.rotation, b.frame.rotation);
  const slide: (u: number) => IAutoMovieVector3 =
    AutoMovieCoreVector3.prepareLerp(from, to);
  return (u: number): IAutoMovieRigidTransform => aligned(turn(u), slide(u));
}
