import type {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieInstanceVariation,
} from "@automovie/interface";

/**
 * The largest axis magnitude any slot of one set can reach. A direct
 * compiled input can reverse two axes while preserving orientation.
 *
 * An explicit block states each slot's scale outright, so its own transforms
 * are the answer and the seeded ranges never apply. The reduction is a loop
 * rather than a spread because a set may declare a hundred thousand explicit
 * transforms, and spreading three hundred thousand arguments into `Math.max`
 * exceeds the engine's argument limit and throws instead of measuring.
 */
export function maximumInstanceScale(
  instanceSet: IAutoMovieCompiledInstanceSet,
): number {
  if (instanceSet.layout.kind === "explicit") {
    let maximum: number = Number.EPSILON;
    for (const transform of instanceSet.layout.transforms)
      maximum = Math.max(
        maximum,
        Math.abs(transform.scale.x),
        Math.abs(transform.scale.y),
        Math.abs(transform.scale.z),
      );
    return maximum;
  }
  const range: IAutoMovieInstanceVariation.IScale3 | undefined =
    instanceSet.variation.scale3;
  return range === undefined
    ? Math.max(
        Math.abs(instanceSet.variation.scale.min),
        Math.abs(instanceSet.variation.scale.max),
      )
    : Math.max(
        Math.abs(range.min.x),
        Math.abs(range.min.y),
        Math.abs(range.min.z),
        Math.abs(range.max.x),
        Math.abs(range.max.y),
        Math.abs(range.max.z),
      );
}
