import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";


/** Zero the station derivatives that define a free constant extension. */
export function constant(
  inputs: IAutoMovieLoftViewRead.IJets,
): IAutoMovieLoftViewRead.IJets {
  return {
    extents: inputs.extents.map(
      (jet: readonly number[]): [number, number, number] => [jet[0]!, 0, 0],
    ),
    shoulders: inputs.shoulders.map(
      (jet: readonly number[]): [number, number, number] => [jet[0]!, 0, 0],
    ),
  };
}
