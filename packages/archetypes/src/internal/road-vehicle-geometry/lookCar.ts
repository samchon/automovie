import type { ICarBuild } from "./ICarBuild";
import type { ICarLooks } from "./ICarLooks";

/**
 * The looks of a car's parts by its build, and their densities against the
 * body's, which is 1.
 */
export function lookCar(build: ICarBuild): ICarLooks {
  return {
    body: { color: build.bodyColor },
    door: { color: build.doorColor },
    glass: { color: build.glassColor, density: build.density.glass },
    cloth: { color: build.seatColor, density: build.density.cloth },
    metal: { color: build.metalColor },
    dark: { color: build.trimColor },
    grey: { color: build.columnColor },
    tyre: { color: build.tyreColor, surface: "rubber" },
    engine: { color: build.engineColor },
  };
}
