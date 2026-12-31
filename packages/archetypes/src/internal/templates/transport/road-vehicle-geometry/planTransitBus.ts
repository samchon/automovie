import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { AutoMovieArchetypeTransitBus } from "../../../../templates/vehicles/AutoMovieArchetypeTransitBus";
import type { ITransitBusPlan } from "./ITransitBusPlan";

/** Derives the places that several parts of a bus share from its build and its colors. */
export function planTransitBus(
  build: AutoMovieArchetypeTransitBus.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeTransitBus.Colored, string>>,
): ITransitBusPlan {
  const { axle, tyre, housing } = build;
  return {
    ...build,
    half: scaled<never>(0.5, build.width),
    end: scaled<never>(0.5, build.length),
    top: sum<never>(build.floor, build.ceiling),
    archTop: sum<never>(scaled<never>(2, tyre.radius), housing.over),
    rear: difference<never>(axle.front, axle.wheelbase),
    arch: {
      front: sum<never>(tyre.radius, housing.front.along),
      rear: sum<never>(tyre.radius, housing.rear.along),
    },
    well: {
      front: sum<never>(tyre.width, housing.front.across),
      rear: sum<never>(tyre.width, housing.rear.across),
    },
    body: { color: colors.body },
    dark: { color: colors.dark },
    glass: { color: colors.glass, density: build.glassDensity },
    cloth: { color: colors.seats },
    driver: { color: colors.driverSeat },
    poles: { color: colors.poles },
  };
}
