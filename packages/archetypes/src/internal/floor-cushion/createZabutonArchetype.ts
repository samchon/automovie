import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { createCushionSections } from "../soft-cushion/createCushionSections";
import { drawFloorCushion } from "./drawFloorCushion";

/** A flat square Japanese floor cushion. */
export function createZabutonArchetype(
  params: AutoMovieArchetypeFloorCushion.IZabutonParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorCushion.Affordance,
  AutoMovieArchetypeFloorCushion.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  const halfWidth = { operator: "/", left: width, right: 2 } as const;
  const halfLength = { operator: "/", left: length, right: 2 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "floorCushion",
    name: "zabuton",
    draw: drawFloorCushion(params, seed),
    parts: [
      {
        id: "body",
        shape: {
          type: "loft",
          outer: createCushionSections(width, length, thickness, { dimension: "seam" }),
        },
        color: "#5b4a7d",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: {
          part: "body",
          align: { x: "center", y: "max", z: "center" },
          axes: "model",
          offset: { z: { operator: "/", left: length, right: 4 } },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: halfWidth,
        depth: halfLength,
      },
      {
        id: "edgeGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          axes: "model",
          offset: { x: halfWidth },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: { operator: "/", left: thickness, right: 4 },
        length: halfLength,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "fabric" },
  };
}
