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
    metal: { color: build.metalColor, density: build.density.metal },
    dark: { color: build.trimColor },
    grey: { color: build.columnColor },
    tyre: { color: build.tyreColor, density: build.density.tyre, surface: "rubber" },
    engine: { color: build.engineColor, density: build.density.engine },
  };
}
