import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { foreignLimits } from "../authored-measures/foreignLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { bentByShare } from "../bending-parts/bentByShare";
import { touching } from "../contact-surfaces/touching";
import { CRAFT_TOOL_CONSTRAINTS } from "./CRAFT_TOOL_CONSTRAINTS";
import { CRAFT_TOOL_KINDS } from "./CRAFT_TOOL_KINDS";
import { CRAFT_TOOL_SIZES } from "./CRAFT_TOOL_SIZES";
import { CRAFT_TOOL_UNITS } from "./CRAFT_TOOL_UNITS";
import { craftToolEnds } from "./craftToolEnds";

/**
 * A slender hand tool along `+Z`, its butt on the origin: an artist's
 * paintbrush, a conductor's baton, a sewing needle, a knitting needle or a
 * sculptor's loop tool.
 *
 * With a stated `give` the channel `lean` bends a paintbrush's hairs to either side.
 */
export function createCraftTool(
  params: AutoMovieArchetypeCraftTool.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCraftTool.Affordance,
  Dimension
> {
  const { kind, give, ...fixed } = params;
  const length = quantity<Dimension>("length");
  const radius = quantity<Dimension>("radius");
  const grip = quantity<Dimension>("grip");
  // A baton is a plain stick unless its author gives it a bulb.
  const bulb: boolean = kind === "baton" && params.knob !== undefined;
  const steel: boolean = kind === "needle";
  const reference: AutoMovieArchetypeCraftTool.ISize = bulb
    ? { ...CRAFT_TOOL_SIZES.baton, knobLength: CRAFT_TOOL_SIZES.baton.grip }
    : CRAFT_TOOL_SIZES[kind];
  const own: readonly Dimension[] = [
    ...(Object.keys(reference) as Dimension[]),
    ...(bulb ? (["knob"] as const) : []),
  ];
  const ends = craftToolEnds(kind, bulb || kind === "knittingNeedle");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw: withReference<Dimension>(
      {
        family: "craftTool",
        units: CRAFT_TOOL_UNITS,
        fixed,
        limits: bulb
          ? {
              knob: {
                ...authoredLimit<Dimension>("m", "The bulb stands out of the stick."),
                minimum: "radius",
              },
            }
          : kind === "knittingNeedle"
            ? {
                knob: {
                  ...authoredLimit<Dimension>("m", "The stop stands out of the needle."),
                  minimum: "radius",
                },
              }
            : {},
        choices: {
          kind: {
            value: kind,
            // Each kind left out names the sizes that it alone has.
            options: Object.fromEntries(
              CRAFT_TOOL_KINDS.map((of) => [
                of,
                {
                  limits: foreignLimits<Dimension>(
                    CRAFT_TOOL_UNITS,
                    own,
                    Object.keys(CRAFT_TOOL_SIZES[of]) as Dimension[],
                    `A ${of} has it.`,
                  ),
                },
              ]),
            ),
          },
        },
        constraints: CRAFT_TOOL_CONSTRAINTS[kind],
      },
      reference,
    ),
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { z: ends.from } },
          to: { part: null, offset: { z: ends.to } },
        },
        density: steel ? MATERIAL_DENSITIES.steel : MATERIAL_DENSITIES.birch,
        color: steel ? "#b9bec4" : "#c8a874",
      },
      ...ends.parts,
    ],
    connections: ends.connections,
    // The other tools have no hairs.
    ...bentByShare<Dimension>({
      name: "lean",
      part: "hairs",
      about: { x: 1, y: 0, z: 0 },
      sag: kind === "paintbrush" ? give : undefined,
      length: quantity("tipLength"),
      held: "first",
      bothWays: true,
    }),
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: null,
          offset: { z: scaled(0.5, grip) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: kind === "baton" ? "power" : "precision",
        aperture: scaled(2, bulb ? quantity("knob") : radius),
        length: grip,
      },
      {
        id: "tip",
        at:
          kind === "paintbrush"
            ? { part: "hairs", align: { y: "max" }, axes: "model" }
            : { part: null, offset: { z: length } },
        radius: quantity(kind === "loopTool" ? "wire" : "tipRadius"),
      },
      ...(kind === "knittingNeedle"
        ? [
            {
              id: "stitch",
              at: {
                part: null,
                offset: {
                  y: radius,
                  z: difference<Dimension>(length, quantity("stitch")),
                },
              },
              width: scaled<Dimension>(2, radius),
              // As far behind its middle as the point begins before it.
              depth: scaled<Dimension>(
                2,
                difference(quantity("stitch"), quantity("tipLength")),
              ),
            } as const,
          ]
        : []),
      ...(steel
        ? [
            {
              id: "eye",
              at: { part: "eye", align: { y: "center" }, axes: "model", facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } } },
              radius: scaled<Dimension>(0.5, radius),
            } as const,
          ]
        : []),
    ]),
    physics: {
      mass: quantity("mass"),
      material: steel ? "steel" : "wood",
    },
  };
}

type Dimension = AutoMovieArchetypeCraftTool.Dimension;
