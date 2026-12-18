import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypePlatformBed } from "../../models/furniture/AutoMovieArchetypePlatformBed";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

const WOOD: string = "#8a6a4a";

/** A platform bed with a mattress, base and headboard at `-Z`. */
export function createPlatformBedArchetype(
  params: AutoMovieArchetypePlatformBed.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePlatformBed.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawBed(params.kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, length, height, thickness, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeBed.Dimension, number>>;
  const base: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { height: 1 } },
        { factor: -1, powers: { thickness: 1 } },
      ],
    },
    { height, thickness },
  );
  const headboard: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { height: 1 } }, { factor: 0.4 }] },
    { height },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: `${params.kind} bed`,
    dimensions: dimensions.value,
    parts: [
      {
        id: "mattress",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#e7e3da",
        density: 0.3,
      },
      {
        id: "base",
        shape: {
          type: "box",
          width,
          height: base,
          depth: length,
        },
        color: WOOD,
        density: 0.3,
      },
      {
        id: "headboard",
        shape: { type: "box", width, height: headboard, depth: 0.04 },
        color: WOOD,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      {
        parent: { part: "base", align: { y: "max" } },
        child: { part: "mattress", align: { y: "min" } },
      },
      {
        parent: { part: "base", align: { y: "min", z: "min" } },
        child: { part: "headboard", align: { y: "min", z: "max" } },
      },
    ],
    sites: declareBedSites("mattress", width, length),
    physics: { mass, material: "composite", acoustic: "soft" },
  });
}
