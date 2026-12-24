import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypeMattress } from "../../models/furniture/AutoMovieArchetypeMattress";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { MATTRESS_COLOR } from "./MATTRESS_COLOR";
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
        color: params.color ?? MATTRESS_COLOR,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "mattress", align: { y: "min" } },
      },
    ],
    sites: touching(declareBedSites("mattress", width, length)),
    rig: { symmetries: sidesAlike([["leftSide", "rightSide"]]) },
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
