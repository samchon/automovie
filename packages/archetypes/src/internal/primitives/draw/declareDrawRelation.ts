import type { IAutoMovieModelRelation } from "@automovie/interface";

/** State one posed spatial relation between model things. */
export function declareDrawRelation<Id extends string = string>(
  input: IAutoMovieModelRelation<Id>,
): IAutoMovieModelRelation<Id> {
  return input;
}
