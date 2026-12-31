import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** The pushed coordinate stays ahead of the shared stroke and never behind it. */
export function declareCouplingPush(
  input: AutoMovieArchetypeCoupling.IPush,
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingSum, string> {
  return {
    type: "sum",
    id: input.id,
    terms: [
      {
        coordinate: { of: input.pushed },
        factor: 1,
        table: {
          rows: [{ at: 0, value: 0 }, { at: input.way, value: 1 }],
        },
      },
      {
        coordinate: { of: input.by },
        factor: -1,
        table: {
          rows: [{ at: 0, value: 0 }, { at: input.stroke, value: 1 }],
        },
      },
    ],
    range: { least: 0, most: 1 },
  };
}
