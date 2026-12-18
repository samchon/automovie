import type {
  IAutoMovieHumanSourceDefinition,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

/**
 * A definition whose part also carries the reliefs.
 *
 * @param definition The bare definition.
 * @param reliefs The reliefs its build gave the part.
 * @returns The definition with them, or itself without a part or reliefs.
 */
export function humanSeatReliefApply(
  definition: IAutoMovieHumanSourceDefinition,
  reliefs: readonly IAutoMovieLoftRelief[],
): IAutoMovieHumanSourceDefinition {
  return definition.part === null || reliefs.length === 0
    ? definition
    : {
        ...definition,
        part: {
          ...definition.part,
          reliefs: [...(definition.part.reliefs ?? []), ...reliefs],
        },
      };
}
