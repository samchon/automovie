import { AutoMovieGeometryArkitChannels } from "@automovie/geometry";
import type { AutoMovieArkitChannel, IAutoMovieModel } from "@automovie/interface";

/** The shapes of a face that no driver moves and that no expression channel names. */
export function listHumanUndrivenTargets({ parts }: Pick<IAutoMovieModel, "parts">): string[] {
  return [...new Set(parts.flatMap(({ geometry }) => geometry.type !== "mesh" ? [] : (geometry.mesh.targets ?? [])
    .filter(({ driver, name }) => (driver ?? null) === null && !AutoMovieGeometryArkitChannels.has(name as AutoMovieArkitChannel))
    .map(({ name }) => name)))];
}
