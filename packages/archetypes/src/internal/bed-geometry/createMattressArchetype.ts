import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypeMattress } from "../../models/furniture/AutoMovieArchetypeMattress";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

/** A mattress resting directly on the floor. */
export function createMattressArchetype(
  params: AutoMovieArchetypeMattress.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMattress.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bed",
    name: "mattress",
    draw: drawBed("mattress", params, seed),
    parts: [
      {
        id: "mattress",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#e7e3da",
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "mattress", align: { y: "min" } },
      },
    ],
    sites: declareBedSites("mattress", width, length),
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
