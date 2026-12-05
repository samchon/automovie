import type { IAutoMovieConicFieldJet, IAutoMovieViewConic } from "@automovie/interface";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

import { policy } from "./policy";
import { build } from "./build";
import type { Own } from "./Own";

/**
 * Prepare copied station tuples in the source-Hessian algebra.
 *
 * The caller supplies fresh numeric tuples from `fromStation`.
 */
export function source(
  extents: readonly IAutoMovieConicFieldJet.IJet[],
  shoulders: readonly IAutoMovieConicFieldJet.IJet[],
): IAutoMovieViewConic.ICurve<IAutoMovieConicFieldJet.IJet> {
  const own: Own<IAutoMovieConicFieldJet.IJet> = { before: [], after: [] };
  const shared: [
    IAutoMovieConicFieldJet.IJet,
    IAutoMovieConicFieldJet.IJet,
    IAutoMovieConicFieldJet.IJet,
    IAutoMovieConicFieldJet.IJet,
  ] = policy(AutoMovieEngineConicFieldJet.AD, extents, shoulders, own);
  return build(
    AutoMovieEngineConicFieldJet.AD,
    extents,
    shoulders,
    shared,
    own,
  );
}
