import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFireTorch } from "../../models/props/equipment/AutoMovieArchetypeFireTorch";
import { drawLight } from "./drawLight";

/** A period torch standing upright, its wick head mounted above the gripped shaft. */
export function createFireTorchArchetype(
  params: AutoMovieArchetypeFireTorch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireTorch.Affordance,
  AutoMovieArchetypeFireTorch.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const headDiameter = { dimension: "headDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  // The wick head is as tall as it is wide, leaving the shaft clear below it.
  const held = { operator: "-", left: length, right: headDiameter } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "light",
    name: "fire torch",
    draw: drawLight("fireTorch", params, seed),
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: diameter },
          from: { part: null },
          to: { part: null, offset: { y: held } },
        },
        color: "#6b4a2b",
      },
      {
        id: "head",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: headDiameter },
          from: { part: "shaft", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
        color: "#3a3330",
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: held,
      },
      {
        id: "light",
        kind: "socket",
        direction: "along",
        at: { part: "head", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
