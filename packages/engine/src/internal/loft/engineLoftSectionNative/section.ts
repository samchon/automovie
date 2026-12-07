import type { IAutoMovieViewChain } from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineViewChain } from "../../../geometry/AutoMovieEngineViewChain";

/** Admit the numeric chain of field inputs. */
export function section(
  input: IAutoMovieViewChain.IFieldInput,
): IAutoMovieViewChain.ISection {
  const chain: IAutoMovieViewChain.ISection = AutoMovieEngineViewChain.of(
    AutoMovieEngineViewChain.primal(input),
  );
  if (chain.fault !== null)
    throw new AutoMovieEngineLoftAdmissionError(
      `Native split-quarter chain: ${chain.fault}`,
    );
  return chain;
}
