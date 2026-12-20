import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeSpectacles } from "../../models/props/equipment/AutoMovieArchetypeSpectacles";
import { drawWearable } from "./drawWearable";

/**
 * Spectacles standing on their lenses' lower edge, the front at Z zero and a
 * temple back from each end of it.
 */
export function createSpectaclesArchetype(
  params: AutoMovieArchetypeSpectacles.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpectacles.Affordance,
  AutoMovieArchetypeSpectacles.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const thickness = { dimension: "thickness" } as const;
  const temple = { operator: "*", left: 0.5, right: { operator: "-", left: width, right: thickness } } as const;
  const rear = { operator: "*", left: -1, right: depth } as const;
  const temples = [
    { id: "leftTemple", x: temple },
    { id: "rightTemple", x: { operator: "*", left: -1, right: temple } },
  ] as const;
  return {
    type: "model", id: params.id ?? "wearable", location: params.location,
    name: "spectacles",
    draw: drawWearable("spectacles", params, seed),
    parts: [
      {
        id: "front",
        shape: { type: "box", width, height, depth: thickness },
        color: "#1d1f22", opacity: 0.32,
      },
      ...temples.map(
        ({ id, x }) =>
          ({
            id,
            shape: {
              type: "strut",
              radius: { operator: "*", left: 0.5, right: thickness },
              from: {
                part: "front",
                align: { y: "min", z: "min" },
                offset: { x, y: { operator: "*", left: 0.7, right: height } },
              },
              to: { part: null, offset: { x, y: { operator: "*", left: 0.7, right: height }, z: rear } },
            },
            color: "#1d1f22",
          }) as const,
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "front", align: { y: "min", z: "min" } } },
    ],
    sites: [
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: { part: "front", facing: { out: { x: 0, y: 0, z: 1 } } },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "front",
          align: { y: "min", z: "min" },
          offset: { y: { operator: "*", left: 0.4, right: height } },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
