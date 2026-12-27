import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import type { ICarBuild } from "./ICarBuild";
import type { ICarLooks } from "./ICarLooks";

/**
 * The looks of a car's parts by its colors, and their densities against the
 * body's, which is 1.
 */
export function lookCar(
  build: ICarBuild,
  colors: Readonly<Record<AutoMovieArchetypeCar.Colored, string>>,
): ICarLooks {
  return {
    body: { color: colors.body },
    door: { color: colors.doors },
    glass: { color: colors.glass, density: build.density.glass },
    cloth: { color: colors.seats, density: build.density.cloth },
    metal: { color: colors.metal, density: build.density.metal },
    dark: { color: colors.trim },
    grey: { color: colors.column },
    tyre: {
      color: colors.tyres,
      density: build.density.tyre,
      surface: "rubber",
    },
    engine: { color: colors.engine, density: build.density.engine },
    buckle: { color: colors.buckleButtons },
  };
}
