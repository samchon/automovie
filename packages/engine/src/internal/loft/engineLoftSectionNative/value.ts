import type {
  IAutoMovieLoftViewRead,
  IAutoMovieViewChain,
  IAutoMovieViewConic,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineViewChain } from "../../../geometry/AutoMovieEngineViewChain";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";
import { declares } from "./declares";
import { need } from "./need";
import { prepare } from "./prepare";
import { section } from "./section";
import { valued } from "./valued";

/**
 * Prepare a native section's scalar value reader.
 *
 * Throws where a split-quarter chain has no admitted reading.
 */
export function value(
  inputs: IAutoMovieLoftViewRead.IValues,
): (phi: number) => number {
  if (declares(inputs)) {
    const chain: IAutoMovieViewChain.ISection = section(need(valued(inputs)));
    return (phi: number): number => {
      const at: IAutoMovieViewChain.IRead | null =
        AutoMovieEngineViewChain.read(chain, phi);
      if (at === null)
        throw new AutoMovieEngineLoftAdmissionError(
          "The split-quarter chain has no admitted phase reading.",
        );
      return Math.hypot(...at.point);
    };
  }
  const geometry: IAutoMovieViewConic.ICurve = prepare(inputs);
  return (phi: number): number =>
    AutoMovieEngineViewConic.value(geometry, phi);
}
