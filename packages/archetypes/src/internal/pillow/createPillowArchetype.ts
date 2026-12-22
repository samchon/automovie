import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePillow } from "../../models/props/household/AutoMovieArchetypePillow";
import { createCushionSections } from "../soft-cushion/createCushionSections";
import { drawPillow } from "./drawPillow";

/** A swollen bed pillow or throw cushion lying on its broad face. */
export function createPillowArchetype(
  params: AutoMovieArchetypePillow.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePillow.Affordance,
  AutoMovieArchetypePillow.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  const seam = { dimension: "seam" } as const;
  const halfWidth = { operator: "/", left: width, right: 2 } as const;
  const halfLength = { operator: "/", left: length, right: 2 } as const;
  const quarterLength = { operator: "/", left: length, right: 4 } as const;
  const corner = (side: 1 | -1) =>
    ({
      id: side === 1 ? "leftCornerGrip" : "rightCornerGrip",
      kind: "handle",
      symmetry: "none",
      at: {
        part: "cushion",
        axes: "model",
        offset: {
          x: { operator: "*", left: side, right: halfWidth },
          z: halfLength,
        },
        facing: { out: { x: side, y: 0, z: 1 }, along: { x: -side, y: 0, z: 1 } },
      },
      grip: "precision",
      aperture: seam,
      length: quarterLength,
    }) as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "pillow",
    name: params.kind === "bed" ? "bed pillow" : "throw cushion",
    draw: drawPillow(params, seed),
    parts: [
      {
        id: "cushion",
        shape: {
          type: "loft",
          outer: createCushionSections(width, length, thickness, seam),
        },
        color: params.kind === "bed" ? "#eef0f4" : "#8f6f9f",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "cushion", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "restFace",
        kind: "surface",
        at: {
          part: "cushion",
          align: { x: "center", y: "max", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: halfWidth,
        depth: halfLength,
      },
      {
        id: "centerHug",
        kind: "surface",
        at: {
          part: "cushion",
          align: { x: "center", y: "min", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: halfWidth,
        depth: halfLength,
      },
      corner(1),
      corner(-1),
    ],
    physics: { mass: { dimension: "mass" }, material: "fabric" },
  };
}
