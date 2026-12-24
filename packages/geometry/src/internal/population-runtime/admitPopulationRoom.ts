import type {
  IAutoMoviePopulationBlock,
  IAutoMoviePopulationDesign,
  IAutoMoviePopulationLayout,
  IAutoMovieWorldRoute,
} from "@automovie/interface";

import type { TellPopulation } from "./TellPopulation";
import { populationRoom } from "./populationRoom";

/**
 * As many members as have a place. A grid that is too small is told and keeps
 * its members, which continue it. Without `tell` it is silent, since nothing is
 * lost, and any other shortage throws by `say`.
 */
export function admitPopulationRoom(
  population: IAutoMoviePopulationDesign,
  routes: readonly IAutoMovieWorldRoute[],
  say: TellPopulation,
  tell: TellPopulation | undefined,
): Pick<IAutoMoviePopulationDesign, "count" | "blocks"> {
  const name: string = `Population "${population.id}"`;
  function measure(
    layout: IAutoMoviePopulationLayout,
    count: number,
    path: string,
  ): number {
    const room: number = populationRoom(layout, routes);
    if (count <= room) return count;
    if (layout.kind === "grid") {
      tell?.({
        kind: "range",
        path: `${path}count`,
        message: `${name} lays ${count} members in a grid of ${room} places. The others continue it.`,
        value: count,
      });
      return count;
    }
    if (layout.kind === "along-route")
      say({
        kind: room === 0 ? "coverage" : "range",
        path: `${path}layout.route`,
        message:
          room === 0
            ? `${name} references unavailable route "${layout.route}". It has no place for ${count} members.`
            : `${name} route "${layout.route}" must have non-zero length. One member stands on its point.`,
        value: layout.route,
      });
    else
      say({
        kind: "coverage",
        path: `${path}layout.transforms`,
        message: `${name} has ${count} members, and slot ${room} has no explicit transform. ${room} are placed.`,
        value: room,
      });
    return room;
  }
  if (population.blocks === undefined || population.blocks.length === 0)
    return { count: measure(population.layout, population.count, "") };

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
      const count: number = measure(block.layout, asked, `blocks[${index}].`);
      return count >= 1 ? [{ ...block, count }] : [];
    },
  );
  return {
    count: blocks.reduce((sum, { count }): number => sum + count, 0),
    blocks,
  };
}
