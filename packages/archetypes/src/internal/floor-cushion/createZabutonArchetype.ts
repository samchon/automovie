import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { scaled as mul } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { createCushionSections } from "../soft-cushion/createCushionSections";
import { thicknessAt } from "../soft-cushion/thicknessAt";
import { FLOOR_CUSHION_BUILD } from "./FLOOR_CUSHION_BUILD";
import { FLOOR_CUSHION_COLORS } from "./FLOOR_CUSHION_COLORS";
import { drawFloorCushion } from "./drawFloorCushion";
import { sitting } from "../contact-surfaces/sitting";

/** A flat stuffed Japanese floor cushion. */
export function createZabutonArchetype(
  params: AutoMovieArchetypeFloorCushion.IZabutonParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorCushion.Affordance,
  Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const { pinch } = { ...FLOOR_CUSHION_BUILD, ...params.build };
  const edgeX = mul<Dimension>(pinch, width);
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
          outer: createCushionSections<Dimension>(
            width,
            length,
            { dimension: "thickness" },
            { dimension: "seam" },
          ),
        },
        color: { ...FLOOR_CUSHION_COLORS.zabuton, ...params.colors }.cover,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
    ],
    sites: touching([
      sitting({
        id: "seat",
        at: {
          part: "body",
          align: { x: "center", y: "max", z: "center" },
          axes: "model",
          offset: { z: mul(0.25, length) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(0.5, width),
        depth: mul(0.5, length),
      }),
      {
        id: "edgeGrip",
        symmetry: "none",
        at: {
          part: "body",
          axes: "model",
          offset: { x: edgeX },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: thicknessAt<Dimension>("body", edgeX, 0),
        length: mul(0.5, length),
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "fabric" },
  };
}

type Dimension = AutoMovieArchetypeFloorCushion.Dimension;
