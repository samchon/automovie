import { AutoMovieGeometryFilmToleranceOperations as Film } from "@automovie/geometry";
import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { measureTransfer } from "./measureTransfer";

/**
 * Seconds of a limb's move between holds while the legs lift or lower the body.
 *
 * @param rise How far the body rises, metres; negative where it sinks.
 */
export function timeReach(part: IAutoMovieMotionHumanSupport.Part, distance: number, rise: number): number {
  const parts: ReadonlySet<IAutoMovieMotionHumanSupport.Part> = new Set();
  return measureTransfer({
    from: { parts, low: rise > Film.FILM_REFINEMENT }, to: { parts, low: rise < -Film.FILM_REFINEMENT }, travels: new Map([[part, distance]]), turn: 0 })!;
}
