import type {
  IAutoMoviePopulationLayout,
  IAutoMoviePopulationPlacement,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations";
import type { IPopulationCourse } from "./IPopulationCourse";
import { courseDistance } from "./courseDistance";
import { populationCourse } from "./populationCourse";
import { prepareBlockSlots } from "./prepareBlockSlots";
import { preparePopulationFrame } from "./preparePopulationFrame";

/**
 * Prepare how far the design turns each member from the heading of its
 * population, degrees; null where no layout turns any.
 */
export function preparePopulationHeading(
  population: IAutoMoviePopulationPlacement,
): ((slot: number) => number) | null {
  const { layout, blocks = [], count, routes = [] } = population;
  const { local } = preparePopulationFrame(population);
  function read(
    own: IAutoMoviePopulationLayout,
    members: number,
    turned: number,
  ): (slot: number) => number {
    if (own.kind !== "path" || own.facing === undefined) return (): number => 0;
    const { facing } = own;
    const course: IPopulationCourse | null = populationCourse(
      own.along,
      routes,
      local,
    );
    if (course === null) return (): number => 0;
    return (slot): number => {
      const { x, z } = course.at(
        courseDistance(own, course, slot, members),
      ).direction;
      return (atan2Binary64(x, z) * 180) / Math.PI + facing + turned;
    };
  }
  const layouts: IAutoMoviePopulationLayout[] =
    blocks.length === 0 ? [layout] : blocks.map((block) => block.layout);
  if (!layouts.some((own) => own.kind === "path" && own.facing !== undefined))
    return null;
  return blocks.length === 0
    ? read(layout, count, 0)
    : prepareBlockSlots(blocks, (block) =>
        read(block.layout, block.count, block.facing ?? 0),
      );
}
