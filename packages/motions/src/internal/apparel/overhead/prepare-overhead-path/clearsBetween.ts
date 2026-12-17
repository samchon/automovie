import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";

import type { IOverheadSweep } from "../IOverheadSweep";
import { clearsOverheadSweep } from "../clearsOverheadSweep";
import type { IKey } from "./IKey";
import { prepareBetween } from "./prepareBetween";
import { preparePivot } from "./preparePivot";

/**
 * Check a translation of the pivot combined with the shortest rotation.
 */
export function clearsBetween(
  a: IKey,
  b: IKey,
  sweep: IOverheadSweep,
): boolean {
  const pivotOf: ReturnType<typeof preparePivot> = preparePivot(a.pivot);
  const move: ReturnType<typeof prepareBetween> = prepareBetween(a, b);
  const travel: number =
    AutoMovieCoreVector3.distance(pivotOf(a.frame), pivotOf(b.frame)) +
    sweep.radius(a.pivot) *
      AutoMovieCoreQuaternion.angle(a.frame.rotation, b.frame.rotation);
  return clearsOverheadSweep(
    (ratio: number): number => sweep.gap(move(ratio)),
    travel,
    AutoMovieCoreFilmTolerance.SELF,
  );
}
