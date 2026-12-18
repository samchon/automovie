import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRailCarriage } from "../../vehicles/rail/AutoMovieArchetypeRailCarriage";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { boxBetween } from "../vehicle-structures/boxBetween";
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
  const edge: number = RAIL_CARRIAGE_REFERENCE.width / 2 + 0.075;
  const y = [0, RAIL_CARRIAGE_REFERENCE.floor] as const;
  const z = [-length / 2, length / 2] as const;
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
        boxBetween("platform-edge-strip", [edge, edge + FOOT], y, z, {
          color: "#e4b63a",
        }),
        boxBetween("platform-deck", [edge + FOOT, edge + depth], y, z, {
          color: "#a6a29b",
        }),
      ]),
      sites: [
        {
          id: "platform",
          kind: "surface",
          at: {
            part: "platform-edge-strip",
            align: { x: "min", y: "max" },
            offset: { x: depth / 2 },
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
