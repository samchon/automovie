import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import { product } from "../object-parts/product";

/** The section halfway along the blade, measured from the shoulder-to-point chord. */
export function swordMidsection<D extends string>(
  shape: AutoMovieArchetypeSword.IShape,
  width: Measure<D>,
): Readonly<Record<"middle" | "broad", Measure<D>>> {
  const reached = smaller<D>(1, {
    operator: "/",
    left: 0.5,
    right: difference<D>(1, shape.pointLength),
  });
  const taper = (end: number): Measure<D> =>
    difference<D>(1, product<D>(difference<D>(1, end), reached));
  return {
    middle: sum<D>(
      scaled<D>(0.25, shape.curve),
      product<D>(0.5, shape.pointPlace, shape.narrowing, reached, width),
    ),
    broad: product<D>(taper(shape.narrowing), width),
  };
}

type Measure<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
