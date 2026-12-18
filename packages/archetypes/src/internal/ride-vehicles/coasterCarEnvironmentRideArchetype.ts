import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { declareBoxes } from "../vehicle-structures/declareBoxes";

const SHELL = { color: "#a52026", roughness: 0.45 };
const UPHOLSTERY = { color: "#393b43", roughness: 0.87 };

/** A single-seat amusement ride car, a visual proxy without mass. */
export function coasterCarEnvironmentRideArchetype(
  id: string | undefined,
): AutoMovieArchetype<AutoMovieArchetypeEnvironmentRide.CarAffordance, never, null> {
  const width: number = 1.16;
  const depth: number = 1.58;
  const seat = { width: 0.58, depth: 0.45 };
  return readArchetypeOperation(
    AutoMovieArchetype.compile<
      AutoMovieArchetypeEnvironmentRide.CarAffordance,
      never,
      null
    >({
      id,
      name: "Scenic coaster car",
      dimensions: readArchetypeOperation(
        AutoMovieCoreModelCompiler.draw<never>({
          family: "coaster-car",
          units: {},
        }),
      ),
      ...declareBoxes([
        {
          id: "base",
          size: [width, 0.26, depth],
          on: { part: null, offset: { y: 0.03 } },
          by: { y: "min" },
          ...SHELL,
        },
        {
          id: "floor",
          size: [width, 0.11, depth],
          on: { part: null, offset: { y: 0.38 } },
          by: { y: "max" },
          ...UPHOLSTERY,
        },
        {
          id: "seat",
          size: [seat.width, 0.13, seat.depth],
          on: {
            part: "floor",
            align: { y: "max" },
            offset: { x: -0.04, y: 0.43, z: -0.2 },
          },
          by: { y: "max" },
          ...UPHOLSTERY,
        },
        {
          id: "back",
          size: [seat.width, 0.51, 0.13],
          on: {
            part: "seat",
            align: { y: "max", z: "min" },
            offset: { y: -0.065, z: 0.03 },
          },
          by: { y: "min", z: "max" },
          ...UPHOLSTERY,
        },
        {
          id: "front",
          size: [width, 0.28, 0.2],
          on: { part: "floor", align: { y: "max", z: "max" } },
          by: { y: "min", z: "max" },
          ...SHELL,
        },
      ]),
      sites: [
        {
          id: "seat",
          kind: "seat",
          at: { part: "seat", align: { y: "max", z: "max" } },
          ...seat,
          back: 0.445,
        },
        {
          id: "boarding",
          kind: "surface",
          at: {
            part: "floor",
            align: { y: "max" },
            offset: { x: 0.48, z: 0.16 },
          },
          width: 0.2,
          depth: 0.8,
        },
      ],
      physics: null,
    }),
  );
}
