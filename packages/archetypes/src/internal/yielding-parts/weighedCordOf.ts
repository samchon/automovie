import type {
  IAutoMovieModelLine,
  IAutoMovieModelMassRate,
  IAutoMovieModelYieldCord,
} from "@automovie/interface";

import { cordOf } from "./cordOf";

/**
 * The limp cord of a strut and the weight of its own length, or nothing for a stiff one.
 *
 * It is for a cord on a body whose parts divide one weighed total, which gives a strap
 * no weight of its own.
 *
 * @param cord What the author measured of the cord; absent, the part is stiff.
 * @param held Ids of the sites where the cord is fast to the rigid rest.
 */
export function weighedCordOf(
  cord:
    | { readonly matter: IAutoMovieModelLine.IMatter; readonly linearMass: number }
    | undefined,
  held: readonly string[],
): {
  readonly yields?: IAutoMovieModelYieldCord;
  readonly massPer?: IAutoMovieModelMassRate.IMetre;
} {
  if (cord === undefined) return {};
  return {
    ...cordOf(cord.matter, held),
    massPer: { metre: cord.linearMass, along: "y" },
  };
}
