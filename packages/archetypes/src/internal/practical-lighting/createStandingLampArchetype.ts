import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStandingLamp } from "../../models/props/household/AutoMovieArchetypeStandingLamp";
import { LIGHT_BASE } from "./LIGHT_BASE";
import { LIGHT_SHADE_MASS } from "./LIGHT_SHADE_MASS";
import { LIGHT_STEM } from "./LIGHT_STEM";
import { drawLight } from "./drawLight";

/** A round base plate, a stem up to the lampholder and a shade round it. */
export function createStandingLampArchetype(
  params: AutoMovieArchetypeStandingLamp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStandingLamp.Affordance,
  AutoMovieArchetypeStandingLamp.Dimension
> {
  const overall = { dimension: "overall" } as const;
  const stem = { dimension: "stem" } as const;
  const base = { dimension: "base" } as const;
  const height = { dimension: "height" } as const;
  const shade = { dimension: "shade" } as const;
  const mass = { dimension: "mass" } as const;
  const plate = { operator: "*", left: LIGHT_BASE, right: base } as const;
  const foot = { operator: "*", left: 0.5, right: base } as const;
  const post = { operator: "*", left: LIGHT_STEM, right: base } as const;
  const hem = { operator: "-", left: overall, right: height } as const;
  const shaded = { operator: "*", left: 0.5, right: shade } as const;
  const shadeMass: number | undefined = LIGHT_SHADE_MASS[params.kind];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "light",
    name: params.kind === "tableLamp" ? "table lamp" : "floor lamp",
    draw: drawLight(params.kind, params, seed),
    parts: [
      {
        id: "base",
        shape: {
          type: "strut",
          radius: foot,
          from: { part: null },
          to: { part: null, offset: { y: plate } },
        },
        color: "#b8bbbe",
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: post,
          from: { part: "base", align: { y: "max" } },
          to: { part: null, offset: { y: stem } },
        },
        color: "#b8bbbe",
      },
      {
        id: "shade",
        shape: {
          type: "strut",
          radius: shaded,
          from: { part: null, offset: { y: hem } },
          to: { part: null, offset: { y: overall } },
        },
        color: "#efece4",
        ...(shadeMass !== undefined ? { mass: shadeMass } : {}),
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
        at: { part: "stem", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
