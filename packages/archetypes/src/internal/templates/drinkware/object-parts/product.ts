import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

/** The product of one or more authored measurements, as an area or a volume. */
export function product<D extends string>(
  first: IAutoMovieModelDeclaration.IBind<number, D>,
  ...rest: readonly IAutoMovieModelDeclaration.IBind<number, D>[]
): IAutoMovieModelDeclaration.IBind<number, D> {
  return rest.reduce<IAutoMovieModelDeclaration.IBind<number, D>>(
    (left, right) => AutoMovieArchetypeMeasure.product<D>([left, right]),
    first,
  );
}
