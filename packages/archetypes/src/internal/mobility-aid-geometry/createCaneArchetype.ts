import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCane } from "../../models/props/equipment/AutoMovieArchetypeCane";
import { touching } from "../contact-surfaces/touching";
import { drawMobilityAid } from "./drawMobilityAid";
import { mobilityAidConstructionMetal } from "./mobilityAidConstructionMetal";

/**
 * An offset walking cane with a handle over its shaft and a downward floor tip,
 * of its maker's shaft or of the author's.
 */
export function createCaneArchetype(
  params: AutoMovieArchetypeCane.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCane.Affordance,
  AutoMovieArchetypeCane.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const handleLength = { dimension: "handleLength" } as const;
  const handleDiameter = { dimension: "handleDiameter" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const gripRadius = {
    operator: "*",
    left: 0.5,
    right: handleDiameter,
  } as const;
  const shaft = { operator: "-", left: height, right: gripRadius } as const;
  return {
    type: "model",
    id: params.id ?? "mobilityAid",
    location: params.location,
    name: "walking cane",
    draw: drawMobilityAid("cane", params, seed),
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: shaft } },
        },
        color: mobilityAidConstructionMetal,
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: gripRadius,
          from: {
            part: "shaft",
            align: { y: "max" },
            offset: { z: { operator: "*", left: -0.5, right: diameter } },
          },
          to: {
            part: "shaft",
            align: { y: "max" },
            offset: { z: { operator: "-", left: handleLength, right: radius } },
          },
        },
        color: "#2c2f33",
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
