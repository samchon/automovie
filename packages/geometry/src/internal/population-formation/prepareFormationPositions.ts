import type {
  IAutoMovieFormationReform,
  IAutoMoviePopulationLayout,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import type { PopulationPointReader } from "./PopulationPointReader";
import { assertFormationSlot } from "./assertFormationSlot";
import { blendFormationPoint } from "./blendFormationPoint";
import { createPreparedLayouts } from "./createPreparedLayouts";
import { prepareDesignedPoint } from "./prepareDesignedPoint";
import { prepareLocalPopulationPoint } from "./prepareLocalPopulationPoint";

/** Share the design and each local layout between rest and reform readers. */
export function prepareFormationPositions(
  population: IAutoMoviePopulationPlacement,
  world: (point: IAutoMovieVector3) => IAutoMovieVector3,
  prepared: IPopulationPreparedLayouts = createPreparedLayouts(population),
): {
  designed: PopulationPointReader;
  layout: (layout: IAutoMoviePopulationLayout) => PopulationPointReader;
  place: (slot: number, reform?: IAutoMovieFormationReform | null) => IAutoMovieVector3;
  rest: (slot: number, reform?: IAutoMovieFormationReform | null) => IAutoMovieVector3;
} {
  const designed: PopulationPointReader = prepareDesignedPoint(population, prepared);
  const own: IAutoMoviePopulationLayout | undefined =
    (population.blocks?.length ?? 0) > 0 ? undefined : population.layout;
  let layouts: Map<IAutoMoviePopulationLayout, PopulationPointReader> | undefined;
  function layout(target: IAutoMoviePopulationLayout): PopulationPointReader {
    if (target === own) return designed;
    layouts ??= new Map();
    let read: PopulationPointReader | undefined = layouts.get(target);
    if (read === undefined) {
      read = prepareLocalPopulationPoint(population, target, undefined, prepared);
      layouts.set(target, read);
    }
    return read;
  }
  function place(
    slot: number,
    reform: IAutoMovieFormationReform | null = null,
  ): IAutoMovieVector3 {
    const origin: IAutoMovieVector3 | null = designed(slot);
    if (origin === null)
      throw new RangeError(
        `Population "${population.id}" slot ${slot} has no place in its layout.`,
      );
    if (reform === null) return world(origin);
    const { fromLayout, layout: target, progress } = reform;
    // A complete reform needs its source only when the destination is absent.
    if (progress === 1) {
      const destination: IAutoMovieVector3 | null = target === own ? origin : layout(target)(slot);
      if (destination !== null) return world(destination);
      if (target === fromLayout) return world(origin);
    }
    const from: IAutoMovieVector3 =
      fromLayout === undefined || fromLayout === own
        ? origin
        : layout(fromLayout)(slot) ?? origin;
    if (progress === 0 || progress === 1 || target === fromLayout) return world(from);
    const to: IAutoMovieVector3 | null =
      target === own ? origin : layout(target)(slot);
    if (to === null || to === from) return world(from);
    return world(blendFormationPoint(from, to, progress));
  }
  function rest(
    slot: number,
    reform?: IAutoMovieFormationReform | null,
  ): IAutoMovieVector3 {
    assertFormationSlot(population, slot);
    return place(slot, reform);
  }
  return { designed, layout, place, rest };
}
