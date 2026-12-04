import type { IAutoMovieConicHermite, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

import { prepare } from "./prepare";

export function create(
  a: number,
  b: number,
  r: number,
  shared: number,
): IAutoMovieResult<IAutoMovieConicHermite.IPatch | null> {
  return prepare(AutoMovieEngineConicFieldJet.NUMBER, a, b, r, shared);
}
