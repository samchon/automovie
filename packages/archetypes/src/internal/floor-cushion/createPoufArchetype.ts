import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { drawFloorCushion } from "./drawFloorCushion";

/** A round stuffed pouf with rounded rims. */
export function createPoufArchetype(
  params: AutoMovieArchetypeFloorCushion.IPoufParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorCushion.Affordance,
  AutoMovieArchetypeFloorCushion.Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const height = { dimension: "height" } as const;
  const edgeRadius = { dimension: "edgeRadius" } as const;
  const radius = { operator: "/", left: diameter, right: 2 } as const;
  const flat = { operator: "-", left: radius, right: edgeRadius } as const;
  const flatSpan = { operator: "*", left: 2, right: flat } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "floorCushion",
    name: "pouf",
    draw: drawFloorCushion(params, seed),
    parts: [
      {
        id: "body",
        shape: {
          type: "tube",
          segments: 48,
          stations: [
            { y: 0, outer: flat },
            { y: edgeRadius, outer: radius },
            { y: { operator: "-", left: height, right: edgeRadius }, outer: radius },
            { y: height, outer: flat },
          ],
        },
        color: "#b5764a",
      },
    ],
    stands: true,
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: {
          part: "body",
          axes: "model",
          offset: { y: height, z: flat },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: flatSpan,
        depth: flatSpan,
      },
      {
        id: "edgeGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          axes: "model",
          offset: { x: radius, y: { operator: "-", left: height, right: edgeRadius } },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: { operator: "*", left: 2, right: edgeRadius },
        length: flat,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "fabric" },
  };
}
