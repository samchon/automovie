import type { IAutoMovieViolationCollector } from "@automovie/interface";
import { IAutoMovieBuiltEnvironment } from "@automovie/interface";
import { BUILDING_TARGET_LABELS } from "./BUILDING_TARGET_LABELS";
import type { BuildingTarget } from "./BuildingTarget";
import type { Environments } from "./Environments";
import type { IRegistryRecord } from "./IRegistryRecord";
import { targetId } from "./targetId";

/*
 * Gate a relation that cites the architecture graph.
 */
export function validateBuildingTarget(
  target: BuildingTarget,
  rp: string,
  environments: Environments,
  out: IAutoMovieViolationCollector,
): void {
  const matches: readonly IRegistryRecord<IAutoMovieBuiltEnvironment>[] =
    environments.get(target.environment) ?? [];
  if (matches.length !== 1) {
    out.push(
      "type",
      `${rp}.target.environment`,
      matches.length === 0
        ? `built environment "${target.environment}" does not resolve`
        : `built environment "${target.environment}" is ambiguous`,
      target.environment,
    );
    return;
  }
  const environment: IAutoMovieBuiltEnvironment = matches[0]!.value;
  const id: string = targetId(target);
  const declared: boolean =
    target.kind === "space"
      ? environment.spaces.some(
          (item: IAutoMovieBuiltEnvironment["spaces"][number]): boolean =>
            item.id === id,
        )
      : target.kind === "element"
        ? environment.elements.some(
            (item: IAutoMovieBuiltEnvironment["elements"][number]): boolean =>
              item.id === id,
          )
        : target.kind === "boundary"
          ? environment.boundaries.some(
              (
                item: IAutoMovieBuiltEnvironment["boundaries"][number],
              ): boolean => item.id === id,
            )
          : target.kind === "opening"
            ? environment.openings.some(
                (
                  item: IAutoMovieBuiltEnvironment["openings"][number],
                ): boolean => item.id === id,
              )
            : environment.surfaces.some(
                (
                  item: IAutoMovieBuiltEnvironment["surfaces"][number],
                ): boolean => item.surface.id === id,
              );
  if (!declared)
    out.push(
      "type",
      `${rp}.target.${target.kind}`,
      `${BUILDING_TARGET_LABELS[target.kind]} "${id}" does not resolve`,
      id,
    );
}
