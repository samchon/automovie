import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";

/** A flat blade standing on its toe with a round handle on its shoulder. */
export function declareCricketBat(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStick.Dimension>,
  params: AutoMovieArchetypeCricketBat.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCricketBat.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  const length = { dimension: "length" } as const;
  const head = { dimension: "head" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const handle = ({ operator: "+", left: length, right: { operator: "*", left: head, right: -1 } } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cricketBat",
    name: "cricket bat",
    draw,
    parts: [
      {
        id: "blade",
        color: "#e8d3a1",
        shape: { type: "box", width, height: head, depth },
      },
      {
        id: "handle",
        color: "#1d1d1d",
        shape: {
          type: "strut",
          radius: params.handleDiameter / 2,
          from: { part: "blade", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "blade", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "two-hand",
        length: handle,
      },
      {
        id: "blade",
        kind: "surface",
        direction: "normal",
        at: {
          part: "blade",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: head,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
