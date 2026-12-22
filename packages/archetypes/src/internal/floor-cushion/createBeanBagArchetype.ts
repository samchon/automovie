import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { drawFloorCushion } from "./drawFloorCushion";

/** A bean bag: a slumped round bag with a raised back bolster. */
export function createBeanBagArchetype(
  params: AutoMovieArchetypeFloorCushion.IBeanBagParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorCushion.Affordance,
  AutoMovieArchetypeFloorCushion.Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const height = { dimension: "height" } as const;
  const edgeRadius = { dimension: "edgeRadius" } as const;
  const bolsterHeight = { dimension: "bolsterHeight" } as const;
  const bolsterDepth = { dimension: "bolsterDepth" } as const;
  const radius = { operator: "/", left: diameter, right: 2 } as const;
  const flat = { operator: "-", left: radius, right: edgeRadius } as const;
  const bolsterZ = {
    operator: "-",
    left: { operator: "/", left: bolsterDepth, right: 2 },
    right: radius,
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "floorCushion",
    name: "bean bag",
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
        color: "#3f6f8f",
      },
      {
        id: "bolster",
        shape: {
          type: "ellipsoid",
          radii: {
            x: flat,
            y: { operator: "/", left: bolsterHeight, right: 2 },
            z: { operator: "/", left: bolsterDepth, right: 2 },
          },
          latitudes: 16,
          longitudes: 32,
        },
        color: "#3f6f8f",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height, z: bolsterZ } },
        child: { part: "bolster" },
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
        width: { operator: "*", left: 2, right: flat },
        depth: {
          operator: "-",
          left: { operator: "-", left: diameter, right: edgeRadius },
          right: bolsterDepth,
        },
      },
      {
        id: "backBolster",
        kind: "surface",
        at: {
          part: "bolster",
          align: { x: "center", y: "center", z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: flat,
        depth: { operator: "/", left: bolsterHeight, right: 2 },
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
