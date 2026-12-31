import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import type { ICameraServices } from "./ICameraServices";
import { registerFilm } from "./registerFilm";
import { registerPopulationModel } from "./registerPopulationModel";

export function filmQueries(
  registry: IAutoMovieCompilerRegistry,
  services: ICameraServices,
): {
  projection: ReturnType<
    typeof registerFilm<
      Parameters<ICameraServices["projection"]>[0],
      ReturnType<ICameraServices["projection"]>
    >
  >;
  exposure: ReturnType<
    typeof registerFilm<
      Parameters<ICameraServices["exposure"]>[0],
      ReturnType<ICameraServices["exposure"]>
    >
  >;
  placement: ReturnType<
    typeof registerFilm<
      Parameters<ICameraServices["frame"]>[0],
      ReturnType<ICameraServices["frame"]>
    >
  >;
  /** Absent for a reader that keeps no measure beyond its own preparation. */
  populationModel?: ReturnType<typeof registerPopulationModel>;
} {
  return {
    projection: registerFilm(registry, "film.projection", services.projection),
    exposure: registerFilm(registry, "film.exposure", services.exposure),
    placement: registerFilm(registry, "film.frame", services.frame),
    populationModel: registerPopulationModel(registry),
  };
}
