import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageAtlatl } from "../../models/props/equipment/AutoMovieArchetypeStageAtlatl";

/** A flat shaft along `+Y` with its handle at the butt and its spur near the end. */
export function declareStageAtlatl(
  params: AutoMovieArchetypeStageAtlatl.IParams,
  draw: IAutoMovieModelDraw<LongImplementDrawDimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageAtlatl.Affordance,
  LongImplementDrawDimension
> {
  const mass = { dimension: "mass" } as const;
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const gripSetback = { dimension: "gripSetback" } as const;
  const spurSetback = { dimension: "spurSetback" } as const;
  const thickness = { dimension: "thickness" } as const;
  const hold = { operator: "*", left: 0.5, right: gripSetback } as const;
  const spur = { operator: "*", left: -1, right: spurSetback } as const;
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "atlatl",
    draw,
    parts: [
      {
        id: "shaft",
        color: "#8a6a45",
        shape: { type: "box", width, height: length, depth: thickness },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: hold },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: thickness,
        length: gripSetback,
      },
      {
        id: "spur",
        kind: "socket",
        direction: "along",
        at: {
          part: "shaft",
          align: { y: "max", z: "max" },
          offset: { y: spur },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
