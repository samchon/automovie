import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IHangBracedHold } from "./IHangBracedHold";

/**
 * Whether two holds are one place.
 */
export function planHangBracedSame(a: IHangBracedHold, b: IHangBracedHold): boolean {
  return (
    !b.step &&
    a.kind === b.kind &&
    a.floor === b.floor &&
    a.support.kind === b.support.kind &&
    (a.support.kind !== "prop" ||
      (b.support.kind === "prop" &&
        a.support.subject === b.support.subject &&
        a.support.point === b.support.point)) &&
    AutoMovieEngineVector3.distance(a.point, b.point) < 1e-6 &&
    AutoMovieEngineVector3.distance(a.normal, b.normal) < 1e-6 &&
    AutoMovieEngineVector3.distance(a.along, b.along) < 1e-6
  );
}
