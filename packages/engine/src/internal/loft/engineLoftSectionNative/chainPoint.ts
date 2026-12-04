import type { IAutoMovieViewChain } from "@automovie/interface";
import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineViewChain } from "../../../geometry/AutoMovieEngineViewChain";

import { towards } from "./towards";

/*
 * Point0 of a chain: its ray reader's arc point, with no derivative.
 */
export function chainPoint(
  chain: IAutoMovieViewChain.ISection,
): (phi: number) => [number, number] {
  return (phi: number): [number, number] => {
    const at: IAutoMovieViewChain.IRead | null = AutoMovieEngineViewChain.read(
      chain,
      phi,
    );
    if (at === null)
      throw new AutoMovieEngineLoftAdmissionError(
        "The split-quarter chain has no admitted phase reading.",
      );
    return towards(at.point).p;
  };
}
