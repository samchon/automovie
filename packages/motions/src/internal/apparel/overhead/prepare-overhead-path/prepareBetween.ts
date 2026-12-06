import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieRigidTransform, IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";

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
    AutoMovieEngineQuaternion.prepareSlerp(
      a.frame.rotation,
      b.frame.rotation,
    );
  const slide: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from, to);
  return (u: number): IAutoMovieRigidTransform => aligned(turn(u), slide(u));
}
