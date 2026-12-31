import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../../../../templates/props/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Length<D extends string> = IAutoMovieModelDeclaration.IExpression<D>;

/** The grip leaves a quarter of the uncovered handle beyond its outer end. */
export function stretcherEnds<D extends string>(
  length: Length<D>,
  handle: Length<D>,
  build: AutoMovieArchetypeClinicalMedical.IStretcherBuild,
) {
  const grip = scaled(build.gripLength, handle);
  const bare = scaled(0.25, difference(handle, grip));
  const end = sum(scaled(0.5, length), handle);
  const outer = difference(end, bare);
  const middle = difference(outer, scaled(0.5, grip));
  const spreader = scaled(build.spreaders, length);
  return [
    { end: "Head", tip: scaled(-1, end), start: scaled(-1, outer), middle: scaled(-1, middle), spreader: scaled(-1, spreader) },
    { end: "Foot", tip: end, start: difference(outer, grip), middle, spreader },
  ] as const;
}
