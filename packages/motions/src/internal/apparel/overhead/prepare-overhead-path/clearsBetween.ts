import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";

import { clearsOverheadSweep } from "../clearsOverheadSweep";
import type { IOverheadSweep } from "../IOverheadSweep";
import type { IKey } from "./IKey";
import { prepareBetween } from "./prepareBetween";
import { preparePivot } from "./preparePivot";

/**
 * Check a translation of the pivot combined with the shortest rotation.
 */
export function clearsBetween(a: IKey, b: IKey, sweep: IOverheadSweep): boolean {
  const pivotOf: ReturnType<typeof preparePivot> = preparePivot(a.pivot);
  const move: ReturnType<typeof prepareBetween> = prepareBetween(a, b);
  const travel: number =
    AutoMovieEngineVector3.distance(pivotOf(a.frame), pivotOf(b.frame)) +
    sweep.radius(a.pivot) *
      AutoMovieEngineQuaternion.angle(a.frame.rotation, b.frame.rotation);
  return clearsOverheadSweep(
    (ratio: number): number => sweep.gap(move(ratio)),
    travel,
    AutoMovieEngineFilmTolerance.SELF,
  );
}
