import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSnowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";
import { SNOWBOARD_FORM } from "./SNOWBOARD_FORM";
import { SNOWBOARD_SIZE } from "./SNOWBOARD_SIZE";

/**
 * A deck lofted through five sections, waisted in the middle and raised at both
 * ends, with a binding pad at each foot. The nose is toward -Z.
 */
export function declareSnowboard(
  dimensions: IAutoMovieModelDimensions<"mass">,
  id: string | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSnowboard.Affordance, "mass"> {
  const { mass } = dimensions.values as Readonly<Record<"mass", number>>;
  const { length, waist, stance } = SNOWBOARD_SIZE;
  const { hip, tip, thickness, rise } = SNOWBOARD_FORM;
  const pad = { height: 0.015, depth: 0.12 } as const;
  const sections = [
    { z: -length / 2, half: tip / 2, y: rise },
    { z: -length / 3, half: hip / 2, y: 0 },
    { z: 0, half: waist / 2, y: 0 },
    { z: length / 3, half: hip / 2, y: 0 },
    { z: length / 2, half: tip / 2, y: rise },
  ] as const;
  const bindings = [
    { name: "frontBinding", z: -stance / 2 },
    { name: "rearBinding", z: stance / 2 },
  ] as const;
  return {
    id,
    name: "snowboard",
    dimensions,
    parts: [
      {
        id: "deck",
        color: "#35999e",
        shape: {
          type: "loft",
          outer: sections.map(({ z, half, y }) => [
            { x: -half, y, z },
            { x: half, y, z },
            { x: half, y: y + thickness, z },
            { x: -half, y: y + thickness, z },
          ]),
        },
      },
      ...bindings.map(
        ({ name }): IAutoMovieModelElement => ({
          id: name,
          color: "#25384a",
          shape: {
            type: "box",
            width: waist,
            height: pad.height,
            depth: pad.depth,
          },
        }),
      ),
    ],
    connections: bindings.map(
      ({ name, z }): IAutoMovieModelConnection => ({
        parent: { part: "deck", offset: { y: thickness, z } },
        child: { part: name, align: { y: "min" } },
      }),
    ),
    sites: [
      {
        id: "deck",
        kind: "surface",
        at: { part: "deck", offset: { y: thickness } },
        width: waist,
        depth: (2 * length) / 3,
      },
      ...bindings.map(
        ({
          name,
        }): IAutoMovieModelSite<AutoMovieArchetypeSnowboard.Affordance> => ({
          id: name,
          kind: "surface",
          at: { part: name, align: { y: "max" } },
          width: waist,
          depth: pad.depth,
        }),
      ),
      {
        id: "leftEdge",
        kind: "socket",
        at: { part: "deck", offset: { x: waist / 2 } },
      },
      {
        id: "rightEdge",
        kind: "socket",
        at: { part: "deck", offset: { x: -waist / 2 } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
