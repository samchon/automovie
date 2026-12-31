import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** Hold a coordinate at a stated value, or 0, while every entry of `while` holds. */
export function declareCouplingHold(
  input: AutoMovieArchetypeCoupling.IHold,
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingSum, string> {
  const at = input.at ?? 0;
  return {
    type: "sum",
    id: input.id,
    terms: [{ coordinate: { of: input.held }, factor: 1 }],
    range: { least: at, most: at },
    while: [
      { coordinate: { of: input.held }, range: { least: at, most: at } },
      ...input.while.map(({ by, from, to }) => ({
        coordinate: { of: by },
        range: { least: from, most: to },
      })),
    ],
  };
}
