import type { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import type { ITransitBusPlan } from "./ITransitBusPlan";

/** Derives the places that several parts of a bus share from its build and its colors. */
export function planTransitBus(
  build: AutoMovieArchetypeTransitBus.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeTransitBus.Colored, string>>,
): ITransitBusPlan {
  const { axle, tyre, housing, door } = build;
  return {
    ...build,
    half: 0.5 * build.width,
    end: 0.5 * build.length,
    top: build.floor + build.ceiling,
    archTop: 2 * tyre.radius + housing.over,
    rear: axle.front - axle.wheelbase,
    arch: {
      front: tyre.radius + housing.front.along,
      rear: tyre.radius + housing.rear.along,
    },
    well: {
      front: tyre.width + housing.front.across,
      rear: tyre.width + housing.rear.across,
    },
    doorways: [
      { door: "front", z: door.front, pole: -1 },
      { door: "rear", z: door.rear, pole: 1 },
    ],
    body: { color: colors.body },
    dark: { color: colors.dark },
    glass: { color: colors.glass, density: build.glassDensity },
    cloth: { color: colors.seats },
    driver: { color: colors.driverSeat },
    poles: { color: colors.poles },
  };
}
