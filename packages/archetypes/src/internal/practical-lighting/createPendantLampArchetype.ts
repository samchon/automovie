import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePendantLamp } from "../../models/props/household/AutoMovieArchetypePendantLamp";
import { LIGHT_CORD } from "./LIGHT_CORD";
import { drawLight } from "./drawLight";

/** A shade hanging mouth down on its cord from a ceiling hook at the origin. */
export function createPendantLampArchetype(
  params: AutoMovieArchetypePendantLamp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePendantLamp.Affordance,
  AutoMovieArchetypePendantLamp.Dimension
> {
  const cord = { dimension: "cord" } as const;
  const height = { dimension: "height" } as const;
  const shade = { dimension: "shade" } as const;
  const mass = { dimension: "mass" } as const;
  const end = { part: "cord", align: { y: "max" } } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "light",
    name: "pendant",
    draw: drawLight("pendant", params, seed),
    parts: [
      {
        id: "cord",
        shape: {
          type: "strut",
          radius: LIGHT_CORD,
          from: { part: null },
          to: {
            part: null,
            offset: { y: { operator: "*", left: -1, right: cord } },
          },
        },
        color: "#2c2f33",
      },
      {
        id: "shade",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: shade },
          from: {
            ...end,
            axes: "model",
            offset: { y: { operator: "*", left: -1, right: height } },
          },
          to: end,
        },
        color: "#d9d4c7",
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shade",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: shade,
      },
      {
        id: "light",
        kind: "socket",
        direction: "along",
        at: {
          part: "shade",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      { id: "hook", kind: "hook", at: { part: null } },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
