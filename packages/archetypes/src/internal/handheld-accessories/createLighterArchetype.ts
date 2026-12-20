import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSmoking } from "../../models/props/equipment/AutoMovieArchetypeSmoking";
import type { AutoMovieArchetypeLighter } from "../../models/props/household/AutoMovieArchetypeLighter";
import { drawSmoking } from "./drawSmoking";

/** A pocket lighter standing on its base, its spark wheel across the top. */
export function createLighterArchetype(
  params: AutoMovieArchetypeLighter.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLighter.Affordance,
  AutoMovieArchetypeSmoking.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "length" } as const;
  const depth = { dimension: "diameter" } as const;
  // The wheel's radius is a share of the case depth, and the body is what the
  // wheel's diameter leaves of the height.
  const wheel = { operator: "*", left: 0.3, right: depth } as const;
  const body = {
    operator: "-",
    left: height,
    right: { operator: "*", left: 2, right: wheel },
  } as const;
  const side = { operator: "*", left: 0.2, right: width } as const;
  const axle = { operator: "*", left: 0.1, right: depth } as const;
  const valve = { operator: "*", left: -0.25, right: depth } as const;
  const flame = {
    y: {
      operator: "+",
      left: { operator: "*", left: 2, right: wheel },
      right: 0.015,
    },
    z: { operator: "*", left: 0.3, right: depth },
  } as const;
  const top = { part: "body", align: { y: "max" } } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lighter",
    name: params.model !== undefined ? `lighter ${params.model}` : "lighter",
    draw: drawSmoking("lighter", params, seed),
    parts: [
      {
        id: "body",
        shape: { type: "box", width, height: body, depth },
        color: "#c0392b",
      },
      {
        id: "wheel",
        shape: {
          type: "strut",
          radius: wheel,
          from: {
            ...top,
            offset: {
              x: { operator: "*", left: -1, right: side },
              y: wheel,
              z: axle,
            },
          },
          to: { ...top, offset: { x: side, y: wheel, z: axle } },
        },
        color: "#8a8d91",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
    ],
    joints: [
      {
        id: "wheel",
        kind: "knob",
        at: {
          ...top,
          offset: { y: wheel, z: axle },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: 90,
        carries: ["wheel"],
      },
      {
        id: "valve",
        kind: "button",
        at: { ...top, offset: { z: valve } },
        travel: 0.003,
        carries: [],
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: depth,
        length: body,
      },
      {
        id: "flame",
        kind: "socket",
        direction: "along",
        at: { ...top, offset: flame },
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}
