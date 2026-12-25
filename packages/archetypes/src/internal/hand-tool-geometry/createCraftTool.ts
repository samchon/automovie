import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { bentByShare } from "../bending-parts/bentByShare";
import { touching } from "../contact-surfaces/touching";
import { CRAFT_TOOL_COLORS } from "./CRAFT_TOOL_COLORS";
import { CRAFT_TOOL_FORMS } from "./CRAFT_TOOL_FORMS";
import { CRAFT_TOOL_KNOBS } from "./CRAFT_TOOL_KNOBS";
import { CRAFT_TOOL_DENSITIES } from "./CRAFT_TOOL_DENSITIES";
import { CRAFT_TOOL_SIZES } from "./CRAFT_TOOL_SIZES";
import { CRAFT_TOOL_UNITS } from "./CRAFT_TOOL_UNITS";
import { craftToolConstraints } from "./craftToolConstraints";
import { craftToolEnds } from "./craftToolEnds";
import { craftToolLaws } from "./craftToolLaws";
import { craftToolSizes } from "./craftToolSizes";

/**
 * A slender hand tool along `+Z`, its butt on the origin, built from the parts
 * its form names.
 *
 * With a stated `give` the channel `lean` bends its hairs to either side.
 */
export function createCraftTool(
  params: AutoMovieArchetypeCraftTool.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCraftTool.Affordance,
  Dimension
> {
  const { kind, form: stated, give, colors: chosen, ...fixed } = params;
  const { form, reference } =
    stated === undefined ? named(params) : { form: stated, reference: {} };
  const length = quantity<Dimension>("length");
  const radius = quantity<Dimension>("radius");
  const grip = quantity<Dimension>("grip");
  const own = craftToolSizes(form);
  const laws = craftToolLaws(form);
  const details = Object.keys(laws) as Dimension[];
  const colors = { ...CRAFT_TOOL_COLORS[form.material], ...chosen };
  const ends = craftToolEnds(form, colors);
  const knob = typeof form.butt === "string" ? undefined : form.butt;
  const looped: boolean = form.end === "loop";
  const tufted: boolean = form.end === "hairs";
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind ?? "craft-tool",
    name: form.name,
    draw: withReference<Dimension>(
      {
        family: "craftTool",
        units: CRAFT_TOOL_UNITS,
        fixed,
        limits: {
          ...(stated === undefined
            ? {}
            : authoredLimits<Dimension>(
                CRAFT_TOOL_UNITS,
                Object.fromEntries(
                  own.map((id) => [id, `The ${form.name} has a stated ${id}.`]),
                ),
              )),
          ...authoredLimits<Dimension>(
            CRAFT_TOOL_UNITS,
            Object.fromEntries(
              details.map((id) => [id, `The ${form.name} has a ${id}.`]),
            ),
          ),
          ...(knob === undefined
            ? {}
            : {
                knob: {
                  ...authoredLimit<Dimension>("m", "The knob stands out of the shaft."),
                  minimum: "radius" as const,
                },
              }),
        },
        choices: { parts: foreignSizes<Dimension>(CRAFT_TOOL_UNITS, [...own, ...details]) },
        constraints: craftToolConstraints(form),
        laws,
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
        density: CRAFT_TOOL_DENSITIES[form.material],
        color: colors.shaft,
      },
      ...ends.parts,
    ],
    connections: ends.connections,
    ...bentByShare<Dimension>({
      name: "lean",
      part: "hairs",
      about: { x: 1, y: 0, z: 0 },
      sag: tufted ? give : undefined,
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
        aperture: scaled(2, knob?.held === true ? quantity("knob") : radius),
        length: grip,
      },
      {
        id: "tip",
        at: tufted
          ? { part: "hairs", align: { y: "max" }, axes: "model" }
          : { part: null, offset: { z: length } },
        radius: quantity(looped ? "wire" : "tipRadius"),
      },
      ...(form.stitch === true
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
      ...(form.butt === "eye"
        ? [
            {
              id: "eye",
              at: { part: "eye", align: { y: "center" }, axes: "model", facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } } },
              radius: scaled<Dimension>(0.5, quantity("eyeWidth")),
            } as const,
          ]
        : []),
    ]),
    physics: { mass: quantity("mass"), material: form.material },
  };
}

type Dimension = AutoMovieArchetypeCraftTool.Dimension;

/** The parts of a named tool and the sizes it has until its author states others. */
function named(params: AutoMovieArchetypeCraftTool.INamedParams): {
  form: AutoMovieArchetypeCraftTool.IForm;
  reference: AutoMovieArchetypeCraftTool.ISize;
} {
  const { kind } = params;
  const form = CRAFT_TOOL_FORMS[kind];
  const reference = CRAFT_TOOL_SIZES[kind];
  const added =
    params.knob === undefined ? undefined : CRAFT_TOOL_KNOBS[kind];
  return added === undefined
    ? { form, reference }
    : {
        form: { ...form, butt: added },
        // The hand closes on the whole knob.
        reference: { ...reference, knobLength: params.grip ?? reference.grip },
      };
}
