import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanConicLoftPart } from "./humanConicLoftPart";

/**
 * Read complete controls in the caller's actual cap/relief scope before
 * lofting. Native requests share the canonical source owner. Ordinary
 * requests use the existing source producer with turn-density sampling
 * absent; scalar functions retain the caller's explicit station grid and
 * actual caps.
 */
export function humanConicLoftSource(
  family: IAutoMovieHumanConicLoft.IFamily,
  requested: number[] = family.knots,
): IAutoMovieViewPart {
  return family.native === undefined
    ? humanConicLoftPart({ ...family, turn: undefined }, requested)
    : family.native.source(family);
}
