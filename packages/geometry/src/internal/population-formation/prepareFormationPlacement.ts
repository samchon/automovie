import type {
  IAutoMovieFormationReform,
  IAutoMoviePopulationLayout,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import type { PopulationPointReader } from "./PopulationPointReader";
import { assertFormationSlot } from "./assertFormationSlot";
import { prepareDesignedPoint } from "./prepareDesignedPoint";
import { prepareFormationVectorBlend } from "./prepareFormationVectorBlend";
import { prepareLocalPopulationPoint } from "./prepareLocalPopulationPoint";

/**
 * Prepare where each member stands, at rest or on its way to another layout. A
 * member for which that layout has no place stays where it comes from.
 */
export function prepareFormationPlacement(
  population: IAutoMoviePopulationPlacement,
  world: (point: IAutoMovieVector3) => IAutoMovieVector3,
  prepared?: IPopulationPreparedLayouts,
): (
  slot: number,
  reform?: IAutoMovieFormationReform | null,
) => IAutoMovieVector3 {
  const designed: PopulationPointReader = prepareDesignedPoint(
    population,
    prepared,
  );
  const layouts: Map<IAutoMoviePopulationLayout, PopulationPointReader> =
    new Map();
  function layoutPoint(
    layout: IAutoMoviePopulationLayout,
    slot: number,
  ): IAutoMovieVector3 | null {
    let read: PopulationPointReader | undefined = layouts.get(layout);
    if (read === undefined)
      layouts.set(
        layout,
        (read = prepareLocalPopulationPoint(
          population,
          layout,
          undefined,
          prepared,
        )),
      );
    return read(slot);
  }
  return (slot, reform = null): IAutoMovieVector3 => {
    assertFormationSlot(population, slot);
    const rest: IAutoMovieVector3 | null = designed(slot);
    if (rest === null)
      throw new RangeError(
        `Population "${population.id}" slot ${slot} has no place in its layout.`,
      );
    if (reform === null) return world(rest);
    const from: IAutoMovieVector3 =
      (reform.fromLayout && layoutPoint(reform.fromLayout, slot)) ?? rest;
    const to: IAutoMovieVector3 = layoutPoint(reform.layout, slot) ?? from;
    return world(prepareFormationVectorBlend(from, to)(reform.progress));
  };
}
