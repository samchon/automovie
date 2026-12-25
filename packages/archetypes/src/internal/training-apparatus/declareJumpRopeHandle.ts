import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { touching } from "../contact-surfaces/touching";
import type { JumpRopeHandleDimension } from "./JumpRopeHandleDimension";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

/** A round barrel along Z that takes the cord at its `+Z` tip. */
export function declareJumpRopeHandle(
  draw: IAutoMovieModelDraw<JumpRopeHandleDimension>,
  params: Pick<AutoMovieArchetypeJumpRope.IParams, "id" | "location" | "colors">,
): IAutoMovieModelDeclaration<"grip" | "cordSocket", JumpRopeHandleDimension> {
  const colors = { ...TRAINING_COLORS.jumpRope, ...params.colors };
  const length = { dimension: "handleLength" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const radius = { operator: "*", left: 0.5, right: gripDiameter } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "jumpRopeHandle",
    name: "skipping rope handle",
    draw,
    parts: [
      {
        id: "barrel",
        color: colors.handles,
        shape: {
          type: "strut",
          radius,
          from: {
            part: null,
            offset: { z: { operator: "*", left: -0.5, right: length } },
          },
          to: {
            part: null,
            offset: { z: { operator: "*", left: 0.5, right: length } },
          },
        },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "barrel",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: gripDiameter,
        length,
      },
      {
        id: "cordSocket",
        at: {
          part: "barrel",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "plastic",
    },
  };
}
