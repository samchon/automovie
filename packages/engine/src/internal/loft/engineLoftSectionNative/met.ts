import type { IAutoMovieViewChain } from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";
import type { Reader } from "./Reader";

/** Read a chain's met ray at a phase, or throw the refusal. */
export function met(read: Reader, phi: number): IAutoMovieViewChain.IReading {
  const at: IAutoMovieViewChain.IReading | null = read(phi);
  if (at === null)
    throw new AutoMovieEngineLoftAdmissionError(
      "The split-quarter chain has no admitted phase reading.",
    );
  return at;
}
