import type {
  IAutoMovieModelCouplingFormula,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { Expression } from "./Expression";

/** Ackermann steering coupling formula for one front wheel from steering wheel `wheel`. */
export function steerWheel(props: {
  readonly id: string;
  readonly ratio: Expression;
  readonly wheelbase: Expression;
  readonly offset: Expression;
}): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCouplingFormula, string> {
  const { id, ratio, wheelbase, offset } = props;
  const middle = { type: "tan", of: { type: "/", left: "leader", right: ratio } } as const;
  return {
    type: "formula",
    id: `${id}Steering`,
    leader: { of: "wheel" },
    follower: { of: id },
    within: 0.005,
    value: {
      type: "atan",
      of: {
        type: "/",
        left: middle,
        right: {
          type: "-",
          left: 1,
          right: { type: "*", left: { type: "/", left: offset, right: wheelbase }, right: middle },
        },
      },
    },
  };
}
