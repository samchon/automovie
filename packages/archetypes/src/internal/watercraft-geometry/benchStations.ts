import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** A bench on either side of the gate. An odd row has its middle bench ahead of the gate. */
export function benchStations<D extends string>(
  first: IAutoMovieModelDeclaration.IExpression<D>,
  pitch: IAutoMovieModelDeclaration.IExpression<D>,
): IAutoMovieModelDeclaration.IExpression<D | "{bench}" | "{bench.half}"> {
  type Scoped = D | "{bench}" | "{bench.half}";
  const index = { dimension: "{bench}" } as const;
  const astern = { dimension: "{bench.half}" } as const;
  const aft: IAutoMovieModelDeclaration.IArithmetic<Scoped> = { operator: ">", left: astern, right: index };
  const steps = sum<Scoped>(difference<Scoped>(index, astern), aft);
  const side = difference<Scoped>(1, scaled<Scoped>(2, aft));
  return sum<Scoped>(scaled<Scoped>(side, first), scaled<Scoped>(steps, pitch));
}
