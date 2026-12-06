import type { IAutoMovieSource, IAutoMovieViewSection, IAutoMovieViewSectionRange } from "@automovie/interface";
import { fault } from "../engineViewSectionConic/fault";
import { ELLIPSE } from "../engineViewSection/ELLIPSE";

import { TOLERANCE } from "./TOLERANCE";
import { measure } from "./measure";

/**
 * Find a section near a requested girth.
 *
 * Accepts the ellipse when its residual passes; otherwise tries one interior
 * shoulder before searching the reach endpoints.
 */
export function nearby(
  box: IAutoMovieViewSection.IBox,
  departures: IAutoMovieViewSection.ISection["shoulders"],
  girth: number,
): IAutoMovieViewSectionRange.IFamily {
  const trials: Map<number, IAutoMovieViewSectionRange.ITrial> = new Map();

  /**
   * Read the family at a station.
   *
   * Public generic algebra callbacks never enter this numeric preparation.
   */
  const at: IAutoMovieViewSectionRange.IFamily["at"] = (
    shoulder: number,
  ): IAutoMovieViewSectionRange.ITrial => {
    const previous: IAutoMovieViewSectionRange.ITrial | undefined =
      trials.get(shoulder);
    if (previous !== undefined) return previous;
    const source: IAutoMovieSource = measure(
      box,
      departures.map(
        (d: number): number => shoulder + d,
      ) as IAutoMovieViewSection.ISection["shoulders"],
    );
    const result: IAutoMovieViewSectionRange.ITrial = {
      source,
      fault: fault(source),
    };
    trials.set(shoulder, result);
    return result;
  };
  function allowed(shoulder: number): boolean {
    return departures.every(
      (d: number): boolean => shoulder + d > 0 && shoulder + d < 1,
    );
  }
  let range: IAutoMovieViewSectionRange.IFamily["range"] = null;
  if (allowed(ELLIPSE)) {
    const anchor: IAutoMovieViewSectionRange.ITrial = at(ELLIPSE);
    if (anchor.fault === null) {
      if (Math.abs(anchor.source.girth - girth) <= TOLERANCE)
        return { range: null, accepted: anchor, at };
      const probe: number =
        girth < anchor.source.girth
          ? ELLIPSE / 2
          : (ELLIPSE + 1) / 2;
      if (allowed(probe)) {
        const other: IAutoMovieViewSectionRange.ITrial = at(probe);
        const low: IAutoMovieViewSectionRange.ITrial =
          probe < ELLIPSE ? other : anchor;
        const high: IAutoMovieViewSectionRange.ITrial =
          probe < ELLIPSE ? anchor : other;
        if (
          other.fault === null &&
          low.source.girth <= girth &&
          girth <= high.source.girth
        )
          range = {
            shoulder: probe < ELLIPSE ? [probe, ELLIPSE] : [ELLIPSE, probe],
            girth: [low.source.girth, high.source.girth],
          };
      }
    }
  }
  return { range, at };
}
