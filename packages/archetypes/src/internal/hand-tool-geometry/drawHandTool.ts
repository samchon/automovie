import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { HAMMER_HEAD } from "./HAMMER_HEAD";
import { HAND_TOOL_DRAW_BANDS } from "./HAND_TOOL_DRAW_BANDS";
import { HAND_TOOL_DRAW_MODELS } from "./HAND_TOOL_DRAW_MODELS";
import { HAND_TOOL_DRAW_UNITS } from "./HAND_TOOL_DRAW_UNITS";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { HandToolDrawKind } from "./HandToolDrawKind";
import type { HandToolDrawModel } from "./HandToolDrawModel";

/**
 * The dimensions of a hand tool or a piece of cutlery. A table knife is one of
 * the two read knives whole.
 */
export function drawHandTool(
  kind: HandToolDrawKind,
  params: Readonly<Partial<Record<HandToolDrawDimension, number>>> & {
    readonly model?: HandToolDrawModel;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<HandToolDrawDimension> {
  const length = {
    minimum: 0, maximum: null, open: "minimum", unit: "m", required: true,
    source: "Measure the selected tool in metres.",
  } as const;
  const mass = {
    minimum: 0, maximum: null, open: "minimum", unit: "kg", required: true,
    source: "Weigh the complete item in kilograms.",
  } as const;
  const shorter = { ...length, maximum: "length", open: "both" } as const;
  const grip = { gripDiameter: length };
  const options: Record<HandToolDrawKind, IAutoMovieModelOption<HandToolDrawDimension>> = {
    hammer: { limits: {
      ...grip, length: { ...length, minimum: HAMMER_HEAD }, mass,
      headMass: { ...mass, maximum: "mass", open: "both", source: "Weigh the head without its handle." },
    } },
    saw: { limits: { ...grip, length, blade: shorter, bladeWidth: length, mass } },
    screwdriver: { bands: HAND_TOOL_DRAW_BANDS.screwdriver, limits: grip },
    fork: { bands: HAND_TOOL_DRAW_BANDS.fork, limits: { ...grip, blade: shorter, bladeWidth: length } },
    ladle: { bands: HAND_TOOL_DRAW_BANDS.ladle, limits: grip },
    spoon: { limits: {
      ...grip, bowl: shorter, mass,
      length: { ...length, maximum: 0.17, source: "This table setting accepts spoons through IKEA DRAGON 17 cm." },
    } },
    knife: {
      limits: grip,
      choices: {
        model: {
          value: params.model,
          options: {
            eichenlaub: { figures: HAND_TOOL_DRAW_MODELS.knife!.eichenlaub },
            robertWelch: { figures: HAND_TOOL_DRAW_MODELS.knife!.robertWelch },
          },
        },
      },
    },
    primingWire: { bands: HAND_TOOL_DRAW_BANDS.primingWire, limits: { mass } },
  };
  return {
    family: "tool",
    units: HAND_TOOL_DRAW_UNITS,
    seed,
    fixed: params,
    choices: { kind: { value: kind, options } },
  };
}
