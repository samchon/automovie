import type {
  AutoMovieVector2Tuple,
  IAutoMovieConicFieldJet,
  IAutoMovieViewChain,
} from "@automovie/interface";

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
