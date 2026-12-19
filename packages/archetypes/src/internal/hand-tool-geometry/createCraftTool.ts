import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { combine } from "../model-laws/combine";
import { CRAFT_TOOL_SIZES } from "./CRAFT_TOOL_SIZES";

/**
 * A slender hand tool along `+Z`, its butt on the origin: an artist's
 * paintbrush, a conductor's baton, a sewing needle or a knitting needle.
 *
 * Its tip touches over the shaft's own square end.
 */
export function createCraftTool(
  params: AutoMovieArchetypeCraftTool.IParams,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCraftTool.Affordance,
  AutoMovieArchetypeCraftTool.Dimension
> {
  const figures = ({
    length,
    radius,
    mass,
  }: AutoMovieArchetypeCraftTool.ISize): {
    figures: Readonly<Record<AutoMovieArchetypeCraftTool.Dimension, number>>;
  } => ({ figures: { length, radius, mass } });
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeCraftTool.Dimension,
    { kind: AutoMovieArchetypeCraftTool.Kind }
  >({
    family: "craftTool",
    units: { length: "m", radius: "m", mass: "kg" },
    choices: {
      kind: {
        value: params.kind,
        options: {
          paintbrush: figures(CRAFT_TOOL_SIZES.paintbrush),
          baton: figures(CRAFT_TOOL_SIZES.baton),
          needle: figures(CRAFT_TOOL_SIZES.needle),
          knittingNeedle: figures(CRAFT_TOOL_SIZES.knittingNeedle),
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const { kind } = dimensions.value.choices;
  const { length, radius, grip, mass } = CRAFT_TOOL_SIZES[kind];
  return AutoMovieArchetype.compile({
    id: params.id ?? kind,
    name: kind,
    dimensions: dimensions.value,
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { z: length } },
        },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { z: combine([0.5, grip]) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: kind === "baton" ? "power" : "precision",
        aperture: combine([2, radius]),
        length: grip,
      },
      {
        id: "tip",
        kind: "socket",
        at: { part: null, offset: { z: length } },
        radius,
      },
      ...(kind === "knittingNeedle"
        ? [
            {
              id: "stitch",
              kind: "surface",
              at: {
                part: null,
                offset: { y: radius, z: combine([1, length], [-1, 0.02]) },
              },
              width: 0.01,
              depth: 0.03,
            } as const,
          ]
        : []),
    ],
    physics: { mass, material: kind === "needle" ? "steel" : "wood" },
  });
}
