import type { IAutoMovieSource, IAutoMovieViewSection, IAutoMovieViewSectionRange } from "@automovie/interface";
import { AutoMovieEngineViewSectionConic } from "../../../geometry/AutoMovieEngineViewSectionConic";
import { viewSectionEllipse } from "../viewSectionEllipse";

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
      fault: AutoMovieEngineViewSectionConic.fault(source),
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
  if (allowed(viewSectionEllipse)) {
    const anchor: IAutoMovieViewSectionRange.ITrial = at(viewSectionEllipse);
    if (anchor.fault === null) {
      if (Math.abs(anchor.source.girth - girth) <= TOLERANCE)
        return { range: null, accepted: anchor, at };
      const probe: number =
        girth < anchor.source.girth
          ? viewSectionEllipse / 2
          : (viewSectionEllipse + 1) / 2;
      if (allowed(probe)) {
        const other: IAutoMovieViewSectionRange.ITrial = at(probe);
        const low: IAutoMovieViewSectionRange.ITrial =
          probe < viewSectionEllipse ? other : anchor;
        const high: IAutoMovieViewSectionRange.ITrial =
          probe < viewSectionEllipse ? anchor : other;
        if (
          other.fault === null &&
          low.source.girth <= girth &&
          girth <= high.source.girth
        )
          range = {
            shoulder: probe < viewSectionEllipse ? [probe, viewSectionEllipse] : [viewSectionEllipse, probe],
            girth: [low.source.girth, high.source.girth],
          };
      }
    }
  }
  return { range, at };
}
