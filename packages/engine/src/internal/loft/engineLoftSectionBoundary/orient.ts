import type { IAutoMovieLoftViewRead, IAutoMovieViewSectionField } from "@automovie/interface";

import { CHAIN } from "./CHAIN";
import { chained } from "./chained";
import { valid } from "./valid";
import { copy } from "./copy";

/**
 * Reflect endpoint inputs along the station, negating first derivatives.
 *
 * Throws for chain inputs, invalid jets or a sign other than ±1.
 */
export function orient(
  inputs: IAutoMovieLoftViewRead.IJets,
  sign: 1 | -1,
): IAutoMovieLoftViewRead.IJets {
  if (chained(inputs)) throw new Error(CHAIN);
  if (!valid(inputs) || (sign !== 1 && sign !== -1))
    throw new Error(
      "A native endpoint reflection needs actual scalar2 and a direction sign of 1 or -1.",
    );
  if (sign === 1) return copy(inputs);
  function change(jet: IAutoMovieViewSectionField.IStationJet): IAutoMovieViewSectionField.IStationJet {
    return [jet[0], -jet[1], jet[2]];
  }
  return {
    extents: [0, 3, 2, 1].map(
      (q: number): IAutoMovieViewSectionField.IStationJet =>
        change(inputs.extents[q]!),
    ),
    shoulders: [3, 2, 1, 0].map(
      (q: number): IAutoMovieViewSectionField.IStationJet =>
        change(inputs.shoulders[q]!),
    ),
  };
}
