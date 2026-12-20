import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypePlatformBed } from "../../models/furniture/AutoMovieArchetypePlatformBed";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

const WOOD: string = "#8a6a4a";

/** A platform bed with a mattress, base and headboard at `-Z`. */
export function createPlatformBedArchetype(
  params: AutoMovieArchetypePlatformBed.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePlatformBed.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const base = { operator: "-", left: height, right: thickness } as const;
  const headboard = { operator: "+", left: height, right: 0.4 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bed",
    name: `${params.kind} bed`,
    draw: drawBed(params.kind, params, seed),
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
  };
}
