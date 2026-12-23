
import { ELLIPSE } from "../engineViewSection/ELLIPSE";
import { fault } from "../engineViewSectionConic/fault";
import { TOLERANCE } from "./TOLERANCE";
import { measure } from "./measure";
import type { IViewSectionRange } from "./IViewSectionRange";
import type { IAutoMovieSource } from "../../../geometry/construction/IAutoMovieSource";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";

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
): IViewSectionRange.IFamily {
  const trials: Map<number, IViewSectionRange.ITrial> = new Map();

  /**
   * Read the family at a station.
   *
   * Public generic algebra callbacks never enter this numeric preparation.
   */
  const at: IViewSectionRange.IFamily["at"] = (
    shoulder: number,
  ): IViewSectionRange.ITrial => {
    const previous: IViewSectionRange.ITrial | undefined =
      trials.get(shoulder);
    if (previous !== undefined) return previous;
    const source: IAutoMovieSource = measure(
      box,
      departures.map(
        (d: number): number => shoulder + d,
      ) as IAutoMovieViewSection.ISection["shoulders"],
    );
    const result: IViewSectionRange.ITrial = {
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
  let range: IViewSectionRange.IFamily["range"] = null;
  if (allowed(ELLIPSE)) {
    const anchor: IViewSectionRange.ITrial = at(ELLIPSE);
    if (anchor.fault === null) {
      if (Math.abs(anchor.source.girth - girth) <= TOLERANCE)
        return { range: null, accepted: anchor, at };
      const probe: number =
        girth < anchor.source.girth ? ELLIPSE / 2 : (ELLIPSE + 1) / 2;
      if (allowed(probe)) {
        const other: IViewSectionRange.ITrial = at(probe);
        const low: IViewSectionRange.ITrial =
          probe < ELLIPSE ? other : anchor;
        const high: IViewSectionRange.ITrial =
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
