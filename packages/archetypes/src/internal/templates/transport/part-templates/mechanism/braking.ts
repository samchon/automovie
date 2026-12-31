import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { PartMeasure } from "./PartMeasure";

/**
 * A brake or a lock that holds a joint wherever it stands while it is on.
 *
 * @param held The joint that is held. It keeps its coordinate.
 * @param by The joint or channel that holds it, free from 0 to `freed`.
 * @param freed The last value of that one at which the joint still moves.
 */
export function braking(held: string, by: string, freed: number): IAutoMovieModelCoupling;
export function braking(
  held: string,
  by: string,
  freed: PartMeasure,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>;
export function braking(
  held: string,
  by: string,
  freed: PartMeasure,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string> {
  return {
    type: "latch",
    id: `${held}Lock`,
    locked: { of: held },
    by: { of: by },
    free: { least: 0, most: freed },
  };
}
