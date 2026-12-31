import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** A catch at each notch, released when `by` passes `freed`. */
export function declareCouplingNotch(
  input: AutoMovieArchetypeCoupling.INotch,
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingSum, string> {
  return {
    type: "sum",
    id: input.id,
    terms: [
      {
        coordinate: { of: input.drawn },
        factor: 1,
        table: {
          rows: [0, ...input.notches].map((at, value) => ({ at, value })),
        },
      },
    ],
    range: { least: 0, most: input.notches.length },
    while: [{ coordinate: { of: input.by }, range: { least: 0, most: input.freed } }],
    oneWay: { toward: "greater", pitch: 1 },
  };
}
