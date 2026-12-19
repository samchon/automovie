import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { combine } from "../model-laws/combine";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { PLATFORM_CONCRETE_DENSITY } from "./PLATFORM_CONCRETE_DENSITY";
import { RAIL_CARRIAGE_REFERENCE } from "./RAIL_CARRIAGE_REFERENCE";

/** A one-car stretch of platform, level with the carriage's floor. */
export function createPlatformRailCarriageArchetype(
  params: AutoMovieArchetypeRailCarriage.IPlatformParams = {},
): AutoMovieArchetype<"platform" | "platformEdge", never> {
  const { FOOT }: typeof AutoMovieArchetypeUnits = AutoMovieArchetypeUnits;
  const depth: number = 11 * FOOT;
  const length: number = 75 * FOOT;
  const edge: number = combine(
    [0.5, RAIL_CARRIAGE_REFERENCE.width],
    [1, 0.075],
  );
  const height: number = RAIL_CARRIAGE_REFERENCE.floor;
  return readArchetypeOperation(
    AutoMovieArchetype.compile<"platform" | "platformEdge", never>({
      id: params.id ?? "railPlatform",
      name: "rail platform",
      dimensions: readArchetypeOperation(
        AutoMovieCoreModelCompiler.draw<never>({
          family: "railPlatform",
          units: {},
        }),
      ),
      ...declareBoxes([
        {
          id: "platform-edge-strip",
          size: [FOOT, height, length],
          on: { part: null, offset: { x: edge } },
          by: { x: "min", y: "min" },
          color: "#e4b63a",
        },
        {
          id: "platform-deck",
          size: [combine([1, depth], [-1, FOOT]), height, length],
          on: { part: "platform-edge-strip", align: { x: "max", y: "min" } },
          by: { x: "min", y: "min" },
          color: "#a6a29b",
        },
      ]),
      sites: [
        {
          id: "platform",
          kind: "surface",
          at: {
            part: "platform-edge-strip",
            align: { x: "min", y: "max" },
            offset: { x: combine([0.5, depth]) },
          },
          width: depth,
          depth: length,
        },
        {
          id: "platformEdge",
          kind: "ledge",
          at: {
            part: "platform-edge-strip",
            align: { x: "min", y: "max" },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          length,
        },
      ],
      physics: { density: PLATFORM_CONCRETE_DENSITY, material: "concrete" },
    }),
  );
}
