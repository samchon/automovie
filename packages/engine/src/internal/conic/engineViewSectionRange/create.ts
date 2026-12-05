import type { IAutoMovieSource, IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineViewSectionConic } from "../../../geometry/AutoMovieEngineViewSectionConic";
import { viewSectionEllipse } from "../viewSectionEllipse";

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
    return AutoMovieEngineViewSectionConic.fault(section) === null
      ? section
      : null;
  }
  if (at(viewSectionEllipse) === null) return null;

  // Scale the finite shoulder bracket's bisection count by the box's
  // perimeter. This is a numerical reach search, not a derivative or
  // girth-error certificate; solve checks its actual final residual.
  const e: IAutoMovieViewSection.ISection["shoulders"] = box.extents;
  const steps: number = Math.min(
    64,
    Math.max(
      0,
      Math.ceil(Math.log2((2 * (e[0] + e[1] + e[2] + e[3])) / TOLERANCE)),
    ),
  );
  function edge(inside: number, outside: number): number {
    let a: number = inside;
    let b: number = outside;
    for (let i: number = 0; i < steps; i++) {
      const m: number = (a + b) / 2;
      if (m === a || m === b) break;
      if (at(m) !== null) a = m;
      else b = m;
    }
    return a;
  }
  const lo: number = edge(viewSectionEllipse, 0);
  const hi: number = edge(viewSectionEllipse, 1);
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
