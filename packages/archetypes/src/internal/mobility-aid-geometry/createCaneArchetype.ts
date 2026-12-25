import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCane } from "../../models/props/equipment/AutoMovieArchetypeCane";
import { touching } from "../contact-surfaces/touching";
import { CANE_COLORS } from "./CANE_COLORS";
import { drawMobilityAid } from "./drawMobilityAid";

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
  const colors = { ...CANE_COLORS, ...params.colors };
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
        color: colors.shaft,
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
        color: colors.handle,
      },
    ],
    // The shaft ends in the handle's middle.
    fits: [{ parts: ["shaft", "handle"], depth: gripRadius }],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "tip",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
