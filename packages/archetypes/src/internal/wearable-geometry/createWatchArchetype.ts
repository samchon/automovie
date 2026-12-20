import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import { drawWearable } from "./drawWearable";

/** A wristwatch resting dial up, its case on the middle of a strap laid along Z. */
export function createWatchArchetype(
  params: AutoMovieArchetypeWatch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWatch.Affordance,
  AutoMovieArchetypeWatch.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const thickness = { dimension: "thickness" } as const;
  const strapWidth = { dimension: "strapWidth" } as const;
  const caseLength = { dimension: "caseLength" } as const;
  return {
    type: "model", id: params.id ?? "wearable", location: params.location,
    name: "watch",
    draw: drawWearable("watch", params, seed),
    parts: [
      {
        id: "strap",
        shape: {
          type: "box",
          width: strapWidth,
          height: thickness,
          depth,
        },
        color: "#2c2f33",
      },
      {
        id: "case",
        shape: { type: "box", width, height, depth: caseLength },
        color: "#b9bcc0",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "strap", align: { y: "min" } } },
      {
        parent: { part: "strap", align: { y: "max" } },
        child: { part: "case", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "case",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: width,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { part: "case", align: { y: "max" } },
        width,
        depth: caseLength,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "strap",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
