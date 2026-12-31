import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelFit,
} from "@automovie/interface";

/** State one permitted part overlap at rest or along joints. */
export function declareDrawFit(
  input: IAutoMovieModelDeclaration.IBind<IAutoMovieModelFit.IDeclared, string>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelFit.IDeclared, string> {
  return input;
}
