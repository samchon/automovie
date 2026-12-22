import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeScrewdriver } from "../../models/props/tool/AutoMovieArchetypeScrewdriver";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/** A screwdriver, its butt on the origin and its steel shank toward `+Y`. */
export function createScrewdriverArchetype(
  params: AutoMovieArchetypeScrewdriver.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeScrewdriver.Affordance,
  HandToolDrawDimension
> {
  const length = { dimension: "length" } as const;
  const blade = { dimension: "blade" } as const;
  const mass = { dimension: "mass" } as const;
  const handle = declareToolHandle(
    { operator: "-", left: length, right: blade },
    { round: true },
  );
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "screwdriver",
    draw: drawHandTool("screwdriver", params, seed),
    parts: [
      handle.part,
      {
        id: "shank",
        shape: {
          type: "strut",
          radius: 0.003,
          from: { part: "handle", align: { y: "max" } },
          to: { part: "handle", align: { y: "max" }, offset: { y: blade } },
        },
        color: "#b9bcc0",
        // Authored, against the other parts: steel beside the handle.
        density: 11,
      },
    ],
    sites: [
      handle.site,
      {
        id: "face",
        kind: "surface",
        direction: "along",
        symmetry: "round",
        at: { part: "shank", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
