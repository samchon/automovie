import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

/** A fracture threshold in joules that breaks a flying part. */
export function declareMatterFracture(
  energy: IAutoMovieModelDeclaration.IExpression<string>,
): AutoMovieArchetypeMatter.Flight {
  return {
    outcome: { fracture: energy },
  };
}
