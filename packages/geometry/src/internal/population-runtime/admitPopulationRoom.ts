import type {
  IAutoMoviePopulationBlock,
  IAutoMoviePopulationDesign,
  IAutoMoviePopulationLayout,
  IAutoMovieWorldRoute,
} from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "../population-formation/IPopulationPreparedLayouts";
import { prepareScatter } from "../population-formation/prepareScatter";
import type { TellPopulation } from "./TellPopulation";
import { populationRoom } from "./populationRoom";
import { tellPopulationShortage } from "./tellPopulationShortage";

/**
 * As many members as have a place. A grid that is too small is told and keeps
 * its members, which continue it, and so does a scatter that is too crowded.
 * Without `tell` both are silent, since nothing is lost, and any other shortage
 * throws by `say`.
 */
export function admitPopulationRoom(
  population: IAutoMoviePopulationDesign,
  routes: readonly IAutoMovieWorldRoute[],
  say: TellPopulation,
  tell: TellPopulation | undefined,
  prepared?: IPopulationPreparedLayouts,
): Pick<IAutoMoviePopulationDesign, "count" | "blocks"> {
  const name: string = `Population "${population.id}"`;
  function measure(
    layout: IAutoMoviePopulationLayout,
    count: number,
    path: string,
    seed: number,
  ): number {
    const room: number = populationRoom(layout, routes, prepared, seed);
    if (count <= room) {
      if (layout.kind !== "scatter" || layout.apart === undefined) return count;
      let crowded: number = 0;
      if (tell !== undefined) {
        const cached = prepared?.scatters.get(layout);
        const scatter =
          cached !== undefined && cached.seed === seed
            ? cached.scatter
            : prepareScatter(layout, seed);
        if (prepared !== undefined && cached === undefined)
          prepared.scatters.set(layout, { seed, scatter });
        crowded = scatter?.crowded(count) ?? 0;
      }
      if (crowded > 0)
        tell?.({
          kind: "range",
          path: `${path}layout.apart`,
          message: `${name} strews ${count} members ${layout.apart} m apart, and ${crowded} found no such place. Each stands where it found the most room.`,
          value: layout.apart,
        });
      return count;
    }
    if (layout.kind === "grid" && layout.outline === undefined) {
      tell?.({
        kind: "range",
        path: `${path}count`,
        message: `${name} lays ${count} members in a grid of ${room} places. The others continue it.`,
        value: count,
      });
      return count;
    }
    say(tellPopulationShortage(name, layout, count, room, path));
    return room;
  }
  if (population.blocks === undefined || population.blocks.length === 0)
    return {
      count: measure(
        population.layout,
        population.count,
        "",
        population.seed,
      ),
    };

  const stated: number = population.blocks.reduce(
    (sum, { count }): number => sum + count,
    0,
  );
  if (stated !== population.count)
    tell?.({
      kind: "range",
      path: "blocks",
      message:
        `${name} has ${population.count} members and blocks for ${stated}. ` +
        (stated < population.count
          ? "The last block takes the others."
          : "The last places stay empty."),
      value: stated,
    });
  // The members past the blocks, or missing for them, are those of the last ones.
  let left: number = population.count;
  const last: number = population.blocks.length - 1;
  const blocks: IAutoMoviePopulationBlock[] = population.blocks.flatMap(
    (block, index): IAutoMoviePopulationBlock[] => {
      const asked: number = index === last ? left : Math.min(left, block.count);
      left -= asked;
      if (!(asked >= 1)) return [];
      // A grid larger than its block is no fault of the block's count.
      const count: number = measure(
        block.layout,
        asked,
        `blocks[${index}].`,
        block.seed ?? population.seed,
      );
      return count >= 1 ? [{ ...block, count }] : [];
    },
  );
  return {
    count: blocks.reduce((sum, { count }): number => sum + count, 0),
    blocks,
  };
}
