import type {
  IAutoMovieModelCouplingFormula,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";

/**
 * How much thinner a roll of tape or cloth is by the share of it that has been wound off, which
 * leads. The cross section that is left says it. A last turn stays on the core.
 *
 * @param full The radius of the full roll, metres.
 * @param core The radius of what it is wound on, metres.
 * @returns The `value` of the formula, metres, the `most` that it reaches, and the radius of the
 *   roll that is `left` then.
 */
export function thinnedRoll<D extends string>(full: Measure<D>, core: Measure<D>): {
  readonly value: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCouplingFormula.ITerm, D>;
  readonly most: Measure<D>;
  readonly left: Measure<D>;
} {
  const most: Measure<D> = scaled(1 - LAST_TURN, difference(full, core));
  const area = (radius: Measure<D>) => ({
    type: "*",
    left: radius,
    right: radius,
  }) as const;
  return {
    value: {
      type: "min",
      left: {
        type: "-",
        left: full,
        right: {
          type: "sqrt",
          of: {
            type: "-",
            left: area(full),
            right: {
              type: "*",
              left: "leader",
              right: { type: "-", left: area(full), right: area(core) },
            },
          },
        },
      },
      right: most,
    },
    most,
    left: difference(full, most),
  };
}

type Measure<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** The share of the wound depth that stays on the core. */
const LAST_TURN: number = 0.05;
