import type { IAutoMovieSource } from "../../../geometry/construction/IAutoMovieSource";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import { ceilLog2Binary64 } from "../../binary64/binary64Operations/ceilLog2Binary64";
import { powBinary64 } from "../../binary64/binary64Operations/powBinary64";
import { bracketedBisection } from "../../numeric-search/bracketedSearch/bracketedBisection";
import { ELLIPSE } from "../engineViewSection/ELLIPSE";
import { fault } from "../engineViewSectionConic/fault";
import { TOLERANCE } from "./TOLERANCE";
import { measure } from "./measure";

/** Admitted common-shoulder reach, with each quarter's departure. */
export function create(
  box: IAutoMovieViewSection.IBox,
  departures: IAutoMovieViewSection.ISection["shoulders"] = [0, 0, 0, 0],
): IAutoMovieViewSection.IRange | null {
  function at(r: number): IAutoMovieSource | null {
    const s: IAutoMovieViewSection.ISection["shoulders"] = departures.map(
      (d: number): number => r + d,
    ) as IAutoMovieViewSection.ISection["shoulders"];
    if (!s.every((x: number): boolean => x > 0 && x < 1)) return null;
    const section: IAutoMovieSource = measure(box, s);
    return fault(section) === null ? section : null;
  }
  if (at(ELLIPSE) === null) return null;

  // Scale the finite shoulder bracket's bisection count by the box's
  // perimeter. This is a numerical reach search, not a derivative or
  // girth-error certificate; solve checks its actual final residual.
  const e: IAutoMovieViewSection.ISection["shoulders"] = box.extents;
  const steps: number = Math.min(
    64,
    Math.max(
      0,
      ceilLog2Binary64((2 * (e[0] + e[1] + e[2] + e[3])) / TOLERANCE),
    ),
  );
  function edge(inside: number, outside: number): number {
    return bracketedBisection(
      (r: number): boolean => at(r) !== null,
      inside,
      outside,
      Math.abs(outside - inside) * powBinary64(2, 0.5 - steps),
      "lower",
    );
  }
  const lo: number = edge(ELLIPSE, 0);
  const hi: number = edge(ELLIPSE, 1);
  function shaped(r: number): IAutoMovieSource {
    return measure(
      box,
      departures.map(
        (d: number): number => r + d,
      ) as IAutoMovieViewSection.ISection["shoulders"],
    );
  }
  const girths: [number, number] = [shaped(lo).girth, shaped(hi).girth];
  return girths[0] < girths[1] ? { shoulder: [lo, hi], girth: girths } : null;
}
