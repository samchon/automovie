import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** The uncut arc about one radial axis and the bearing of the notch after it, in degrees. */
export function rimSector<D extends string = never>(
  index: IAutoMovieModelDeclaration.IBind<number, D>,
  count: number,
  turn: number,
) {
  const pitch = { operator: "/", left: 360, right: count } as const;
  const centre = scaled<D>(index, pitch);
  const half = scaled<D>(0.5, difference<D>(pitch, turn));
  return {
    arc: { from: difference<D>(centre, half), to: sum<D>(centre, half) },
    bearing: scaled<D>(-1, sum<D>(centre, scaled<D>(0.5, pitch))),
  };
}
