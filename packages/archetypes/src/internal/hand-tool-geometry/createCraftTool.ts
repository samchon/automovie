import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { CRAFT_TOOL_SIZES } from "./CRAFT_TOOL_SIZES";

type Dimension = AutoMovieArchetypeCraftTool.Dimension;

/**
 * A slender hand tool along `+Z`, its butt on the origin: an artist's
 * paintbrush, a conductor's baton, a sewing needle, a knitting needle or a
 * sculptor's loop tool.
 *
 * Its tip touches over the shaft's own square end, or a loop tool's over the far
 * side of its wire loop.
 */
export function createCraftTool(
  params: AutoMovieArchetypeCraftTool.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCraftTool.Affordance,
  Dimension
> {
  const figures = ({
    length,
    radius,
    mass,
  }: AutoMovieArchetypeCraftTool.ISize): {
    figures: Readonly<Record<Dimension, number>>;
  } => ({ figures: { length, radius, mass } });
  const { kind } = params;
  const { grip, loop } = CRAFT_TOOL_SIZES[kind];
  const length = { dimension: "length" } as const;
  const radius = { dimension: "radius" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw: {
      family: "craftTool",
      units: { length: "m", radius: "m", mass: "kg" },
      choices: {
        kind: {
          value: kind,
          options: {
            paintbrush: figures(CRAFT_TOOL_SIZES.paintbrush),
            baton: figures(CRAFT_TOOL_SIZES.baton),
            needle: figures(CRAFT_TOOL_SIZES.needle),
            knittingNeedle: figures(CRAFT_TOOL_SIZES.knittingNeedle),
            loopTool: figures(CRAFT_TOOL_SIZES.loopTool),
          },
        },
      },
    },
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          // The shaft ends on the centre line of a loop's wire.
          to:
            loop === undefined
              ? { part: null, offset: { z: length } }
              : { part: "loop", align: { z: "min" }, offset: { z: loop.wire } },
        },
      },
      ...(loop === undefined
        ? []
        : [
            {
              id: "loop",
              shape: {
                type: "torus" as const,
                radius: loop.radius,
                tube: loop.wire,
              },
              // Authored: steel wire on a wooden shaft.
              density: 11,
              color: "#b9bec4",
            },
          ]),
    ],
    ...(loop === undefined
      ? {}
      : {
          connections: [
            {
              // The wire's far edge lies at the tool's length.
              parent: { part: null, offset: { z: length } },
              child: { part: "loop", align: { z: "max" } },
            },
          ],
        }),
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { z: 0.5 * grip },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: kind === "baton" ? "power" : "precision",
        aperture: { operator: "*", left: 2, right: radius },
        length: grip,
      },
      {
        id: "tip",
        kind: "socket",
        at: { part: null, offset: { z: length } },
        radius: loop === undefined ? radius : loop.wire,
      },
      ...(kind === "knittingNeedle"
        ? [
            {
              id: "stitch",
              kind: "surface",
              at: {
                part: null,
                offset: {
                  y: radius,
                  z: { operator: "-", left: length, right: 0.02 },
                },
              },
              width: 0.01,
              depth: 0.03,
            } as const,
          ]
        : []),
    ],
    physics: {
      mass: { dimension: "mass" },
      material: kind === "needle" ? "steel" : "wood",
    },
  };
}
