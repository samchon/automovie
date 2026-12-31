import type { IAutoMovieCountedGroup, IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** The solid outline and the sweep follow the same row from +X to -X. */
export function tineRow<D extends string>(
  teeth: number,
  gap: number,
  width: IAutoMovieModelDeclaration.IBind<number, D>,
) {
  type Scope = D | IAutoMovieCountedGroup.Index;
  const run = sum<never>(teeth, scaled<never>(difference<never>(teeth, 1), gap));
  const left = scaled<Scope>(
    difference<Scope>({ dimension: "{tooth.last}" }, { dimension: "{tooth}" }),
    sum<never>(1, gap),
  );
  return {
    index: "tooth",
    count: { name: "tines", value: teeth, least: 2, reason: "A comb needs at least two tines." },
    pitch: scaled<D>(quotient<never>(1, run), width),
    place: (offset: IAutoMovieModelDeclaration.IExpression<never>, y: IAutoMovieModelDeclaration.IBind<number, D>) => ({
      x: scaled<Scope>(
        difference<Scope>(quotient<Scope>(sum<Scope>(left, offset), run), 0.5),
        width,
      ),
      y,
    }),
  };
}
