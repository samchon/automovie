import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { touching } from "../contact-surfaces/touching";
import { FACING_WEARER } from "./FACING_WEARER";
import { HOLSTER_COLORS } from "./HOLSTER_COLORS";

/**
 * A quiver standing on its bottom at the origin, a tube open upward. The arrows
 * stand on the bottom, their places spread evenly between the walls.
 */
export function declareQuiver(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHolster.Dimension>,
  params: { location?: IAutoMovieCompilerLocation; id?: string; color?: string },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHolster.Affordance,
  AutoMovieArchetypeHolster.Dimension
> {
  const color = params.color ?? HOLSTER_COLORS.quiver;
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const slots = { dimension: "slots" } as const;
  const mass = { dimension: "mass" } as const;
  const wall = { dimension: "wall" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const inner = { operator: "-", left: radius, right: wall } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "holster",
    name: "quiver",
    draw,
    parts: [
      {
        id: "tube",
        color,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: radius, inner },
            { y: length, outer: radius, inner },
          ],
        },
      },
      {
        id: "bottom",
        color,
        shape: { type: "cylinder", radius: inner, height: wall },
      },
    ],
    repeats: [
      {
        course: { type: "offset", offset: {} },
        count: slots,
        first: 1,
        sites: touching([
          {
            id: "slot",
            kind: "socket",
            at: {
              part: "bottom",
              align: { y: "max" },
              spread: { index: "copy", radius: inner },
            },
          },
        ]),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "tube", align: { y: "min" } } },
      {
        parent: { part: "tube", align: { y: "min" } },
        child: { part: "bottom", align: { y: "min" } },
      },
    ],
    sites: touching([
      {
        id: "mount",
        kind: "socket",
        at: { part: "tube", align: { y: "max" } },
      },
      {
        id: "belt",
        kind: "hook",
        at: {
          part: "tube",
          align: { x: "min", y: "max" },
          facing: FACING_WEARER,
        },
      },
      {
        id: "strap",
        kind: "hook",
        at: {
          part: "tube",
          align: { x: "min", y: "center" },
          facing: FACING_WEARER,
        },
      },
    ]),
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
