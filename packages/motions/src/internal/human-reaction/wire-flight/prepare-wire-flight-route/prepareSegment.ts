import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBlend } from "./IBlend";
import { knot } from "./knot";
import { prepareBlend } from "./prepareBlend";

/**
 * A reader of one centripetal Catmull-Rom segment between p1 and p2, at its own
 * parameter u in [0, 1].
 */
export function prepareSegment(
  p0: IAutoMovieVector3,
  p1: IAutoMovieVector3,
  p2: IAutoMovieVector3,
  p3: IAutoMovieVector3,
): (u: number) => IAutoMovieVector3 {
  const t0: number = 0;
  const t1: number = t0 + knot(p0, p1);
  const t2: number = t1 + knot(p1, p2);
  const t3: number = t2 + knot(p2, p3);
  const span: number = t2 - t1;
  const early: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(p0, p1);
  const own: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(p1, p2);
  const late: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(p2, p3);
  const earlySpan: number = t1 - t0;
  const lateSpan: number = t3 - t2;
  const entering: IBlend = prepareBlend(t0, t2);
  const leaving: IBlend = prepareBlend(t1, t3);
  const join: IBlend = prepareBlend(t1, t2);
  return (u: number): IAutoMovieVector3 => {
    const t: number = t1 + span * u;
    const a1: IAutoMovieVector3 = early((t - t0) / earlySpan);
    const a2: IAutoMovieVector3 = own((t - t1) / span);
    const a3: IAutoMovieVector3 = late((t - t2) / lateSpan);
    const b1: IAutoMovieVector3 = entering(a1, a2, t);
    const b2: IAutoMovieVector3 = leaving(a2, a3, t);
    return join(b1, b2, t);
  };
}
