import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** One joint goes toward a direction and never back past its last tooth. */
export function declareCouplingPawl(
  input: AutoMovieArchetypeCoupling.IPawl,
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingSum, string> {
  const range = input.range;
  return {
    type: "sum",
    id: input.id,
    terms: [{ coordinate: { of: input.turned }, factor: 1 }],
    range,
    oneWay: {
      toward: input.toward,
      ...(input.tooth === undefined ? {} : { pitch: input.tooth }),
    },
    while: [
      { coordinate: { of: input.turned }, range },
      ...(input.while ?? []).map(({ by, from, to }) => ({
        coordinate: { of: by },
        range: { least: from, most: to },
      })),
    ],
  };
}
