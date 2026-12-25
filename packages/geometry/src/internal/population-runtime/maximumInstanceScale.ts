import type {
  IAutoMovieInstanceVariation,
  IAutoMoviePopulationMembers,
} from "@automovie/interface";

/**
 * The largest axis magnitude that any member of a population can have.
 *
 * An explicit layout states the scale of each member, so the seeded ranges do
 * not apply to it. The members are read one by one, because a population can
 * state a hundred thousand and a call takes no such number of arguments.
 */
export function maximumInstanceScale(
  population: Pick<
    IAutoMoviePopulationMembers,
    "layout" | "blocks" | "variation"
  >,
): number {
  const { layout, blocks, variation } = population;
  if (layout.kind === "explicit" && (blocks?.length ?? 0) === 0) {
    let maximum: number = Number.EPSILON;
    for (const { scale } of layout.transforms)
      maximum = Math.max(
        maximum,
        Math.abs(scale.x),
        Math.abs(scale.y),
        Math.abs(scale.z),
      );
    return maximum;
  }
  const range: IAutoMovieInstanceVariation.IScale3 | undefined =
    variation.scale3;
  return range === undefined
    ? Math.max(Math.abs(variation.scale.min), Math.abs(variation.scale.max))
    : Math.max(
        Math.abs(range.min.x),
        Math.abs(range.min.y),
        Math.abs(range.min.z),
        Math.abs(range.max.x),
        Math.abs(range.max.y),
        Math.abs(range.max.z),
      );
}
