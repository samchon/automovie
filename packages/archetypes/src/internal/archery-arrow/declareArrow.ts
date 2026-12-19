import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeArrow } from "../../models/archery/AutoMovieArchetypeArrow";
import { HALF } from "../model-laws/HALF";
import { PROJECTILE_DRAG_AREA } from "../stage-prop-geometry/PROJECTILE_DRAG_AREA";
import { PROJECTILE_FLIGHT } from "../stage-prop-geometry/PROJECTILE_FLIGHT";
import { STAGE_SHAFT_TOKEN_PINCH } from "../stage-prop-geometry/STAGE_SHAFT_TOKEN_PINCH";

/** One wooden shaft upright on its nock, its point on top. */
export function declareArrow(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeArrow.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeArrow.Affordance,
  AutoMovieArchetypeArrow.Dimension
> {
  const { length, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeArrow.Dimension, number>
  >;
  const pinched = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  const head = { part: "shaft", align: { y: "max" } } as const;
  const radius: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: diameter,
  });
  return {
    id,
    name: "arrow",
    dimensions,
    parts: [
      {
        id: "shaft",
        color: "#b98d5b",
        surface: "wood",
        shape: { type: "cylinder", radius, height: length },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "nock",
        kind: "socket",
        at: {
          part: "shaft",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "nockGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: STAGE_SHAFT_TOKEN_PINCH },
          facing: pinched,
        },
        grip: "precision",
        aperture: diameter,
        length: STAGE_SHAFT_TOKEN_PINCH,
      },
      {
        id: "shaft",
        kind: "handle",
        symmetry: "round",
        at: { part: "shaft", facing: pinched },
        grip: "precision",
        aperture: diameter,
        length,
      },
      { id: "point", kind: "surface", direction: "along", at: head },
      { id: "tip", kind: "surface", direction: "along", at: head },
    ],
    physics: {
      mass,
      material: "wood",
      rests: "wood",
      drag: {
        coefficient: PROJECTILE_FLIGHT.arrow,
        area: AutoMovieCoreModelCompiler.derive(PROJECTILE_DRAG_AREA, {
          diameter,
        }),
      },
    },
  };
}
