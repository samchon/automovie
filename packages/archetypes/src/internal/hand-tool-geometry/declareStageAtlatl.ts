import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageAtlatl } from "../../models/props/equipment/AutoMovieArchetypeStageAtlatl";
import { touching } from "../contact-surfaces/touching";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { STAGE_ATLATL_BUILD } from "./STAGE_ATLATL_BUILD";
import { STAGE_ATLATL_COLORS } from "./STAGE_ATLATL_COLORS";

/**
 * A flat shaft along `+Y` with its handle at the butt. Near the far end a spur
 * rises from the shaft's face, its point back toward the butt.
 */
export function declareStageAtlatl(
  params: AutoMovieArchetypeStageAtlatl.IParams,
  draw: IAutoMovieModelDraw<LongImplementDrawDimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageAtlatl.Affordance,
  LongImplementDrawDimension
> {
  const build = { ...STAGE_ATLATL_BUILD, ...params.build };
  const colors = { ...STAGE_ATLATL_COLORS, ...params.colors };
  const mass = { dimension: "mass" } as const;
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const gripSetback = { dimension: "gripSetback" } as const;
  const spurSetback = { dimension: "spurSetback" } as const;
  const thickness = { dimension: "thickness" } as const;
  const hold = { operator: "*", left: 0.5, right: gripSetback } as const;
  const spur = { operator: "*", left: -1, right: spurSetback } as const;
  const rise = { dimension: "spurRise" } as const;
  const root = { dimension: "spurLength" } as const;
  const waist = { operator: "*", left: build.point, right: root } as const;
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "atlatl",
    draw,
    parts: [
      {
        id: "shaft",
        color: colors.shaft,
        shape: { type: "box", width, height: length, depth: thickness },
      },
      {
        // The profile's `X` rises from the shaft's face, its `Y` runs up the shaft.
        id: "spur",
        color: colors.spur,
        shape: {
          type: "extrusion",
          depth: { dimension: "spurWidth" },
          outer: [
            { x: 0, y: waist },
            { x: rise, y: 0 },
            { x: rise, y: waist },
            { x: 0, y: root },
          ],
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
      {
        parent: {
          part: "shaft",
          align: { y: "max", z: "max" },
          offset: { y: spur },
          turn: { y: -90 },
        },
        child: { part: "spur" },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: hold },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: thickness,
        length: gripSetback,
      },
      {
        id: "spur",
        at: {
          part: "shaft",
          align: { y: "max", z: "max" },
          offset: { y: spur, z: rise },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ]),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
