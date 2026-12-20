import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";

/** A thin blade reaching out from its heel, with a rectangular shaft on it. */
export function declareIceHockeyStick(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStick.Dimension>,
  params: AutoMovieArchetypeIceHockeyStick.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeIceHockeyStick.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  const length = { dimension: "length" } as const;
  const head = { dimension: "head" } as const;
  const reach = { dimension: "reach" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const shaft = ({ operator: "+", left: length, right: { operator: "*", left: head, right: -1 } } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "iceHockeyStick",
    name: "ice hockey stick",
    draw,
    parts: [
      {
        id: "blade",
        color: "#1d1d1d",
        shape: {
          type: "box",
          width: reach,
          height: head,
          depth: params.bladeThickness,
        },
      },
      {
        id: "shaft",
        color: "#d8d8d8",
        shape: { type: "box", width, height: shaft, depth },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "blade", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "blade", align: { x: "min", y: "max" } },
        child: { part: "shaft", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "shaft",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "two-hand",
        aperture: depth,
        length: shaft,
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
        width: reach,
        depth: head,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
