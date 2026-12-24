import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";

/** Drop the station derivatives of station-jet inputs. */
export function primal(
  input: IAutoMovieViewChain.IFieldInput,
): IAutoMovieViewChain.IInput {
  return {
    points: input.points.map(
      (
        p: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
      ): AutoMovieVector2Tuple => [p[0][0], p[1][0]],
    ),
    tangents: input.tangents.map(
      (
        t: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
      ): AutoMovieVector2Tuple => [t[0][0], t[1][0]],
    ),
    shoulders: input.shoulders.map(
      (s: IAutoMovieConicFieldJet.IJet): number => s[0],
    ),
  };
}
