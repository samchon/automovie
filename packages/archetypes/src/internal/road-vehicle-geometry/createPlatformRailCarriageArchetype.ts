import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRailPlatform } from "../../models/vehicles/rail/AutoMovieArchetypeRailPlatform";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { RAIL_PLATFORM_BUILD } from "./RAIL_PLATFORM_BUILD";
import { RAIL_PLATFORM_COLORS } from "./RAIL_PLATFORM_COLORS";

/** A stretch of platform, level with the floor of the vehicle beside it. */
export function createPlatformRailCarriageArchetype(
  params: AutoMovieArchetypeRailPlatform.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRailPlatform.Affordance, never> {
  const build: AutoMovieArchetypeRailPlatform.IBuild = {
    ...RAIL_PLATFORM_BUILD,
    ...params.build,
  };
  const colors = { ...RAIL_PLATFORM_COLORS, ...params.colors };
  const { depth, height, length, strip } = build;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "railPlatform",
    name: "rail platform",
    draw: {
      family: "railPlatform",
      units: {},
    },
    ...declareBoxes<never>([
      {
        id: "platform-edge-strip",
        size: [strip, height, length],
        on: { part: null, offset: { x: sum<never>(scaled<never>(0.5, build.vehicleWidth), build.gap) } },
        by: { x: "min", y: "min" },
        color: colors.strip,
      },
      {
        id: "platform-deck",
        size: [difference<never>(depth, strip), height, length],
        on: { part: "platform-edge-strip", align: { x: "max", y: "min" } },
        by: { x: "min", y: "min" },
        color: colors.deck,
      },
    ]),
    sites: touching([
      {
        id: "platform",
        at: {
          part: "platform-edge-strip",
          align: { x: "min", y: "max" },
          offset: { x: scaled<never>(0.5, depth) },
        },
        width: depth,
        depth: length,
      },
      {
        id: "platformEdge",
        at: {
          part: "platform-edge-strip",
          align: { x: "min", y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        length,
      },
    ]),
    physics: { density: build.density, material: "concrete" },
  };
}
