import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { BROOM_HEAD } from "./BROOM_HEAD";
import { MOP_PAD } from "./MOP_PAD";
import { LONG_IMPLEMENT_DRAW_BANDS } from "./LONG_IMPLEMENT_DRAW_BANDS";
import { LONG_IMPLEMENT_DRAW_MODELS } from "./LONG_IMPLEMENT_DRAW_MODELS";
import { LONG_IMPLEMENT_DRAW_UNITS } from "./LONG_IMPLEMENT_DRAW_UNITS";
import { SHOVEL_BUILD } from "./SHOVEL_BUILD";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";
import type { LongImplementDrawModel } from "./LongImplementDrawModel";

/**
 * The dimensions of a long implement. A fishing rod is one of Daiwa's Ninja X
 * spinning rods whole.
 */
export function drawLongImplement(
  kind: LongImplementDrawKind,
  params: Readonly<Partial<Record<LongImplementDrawDimension, number>>> & {
    readonly model?: LongImplementDrawModel;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<LongImplementDrawDimension> {
  const length = {
    minimum: 0, maximum: null, open: "minimum", unit: "m", required: true,
    source: "Measure this implement in metres.",
  } as const;
  const mass = {
    minimum: 0, maximum: null, open: "minimum", unit: "kg", required: true,
    source: "Weigh the complete implement.",
  } as const;
  const ground = { length, mass, width: length, shaftDiameter: length };
  // A swept tool's hands stand on the clear shaft above its head.
  const swept = (head: number) => ({
    ...ground,
    length: { ...length, minimum: head },
    upperGripHeight: { ...length, minimum: "lowerGripHeight", maximum: "length", open: "both" },
    lowerGripHeight: { ...length, minimum: head },
  } as const);
  const options: Record<LongImplementDrawKind, IAutoMovieModelOption<LongImplementDrawDimension>> = {
    broom: { limits: swept(BROOM_HEAD) },
    mop: { limits: swept(MOP_PAD) },
    shovel: { limits: {
      ...ground,
      length: { ...length, minimum: SHOVEL_BUILD.blade + SHOVEL_BUILD.grip },
      shaftDiameter: { ...length, maximum: SHOVEL_BUILD.grip, open: "both" },
      crossbar: length,
    } },
    fishingRod: {
      limits: { shaftDiameter: length },
      choices: {
        model: {
          value: params.model,
          options: Object.fromEntries(Object.entries(LONG_IMPLEMENT_DRAW_MODELS.fishingRod!)
            .map(([model, figures]) => [model, { figures }])),
        },
      },
    },
    forestAxe: {
      bands: LONG_IMPLEMENT_DRAW_BANDS.forestAxe,
      limits: {
        pollInset: {
          required: true, minimum: 0, maximum: "headLength", open: "maximum", unit: "m",
          source: "Measure from the poll to the back of the hickory handle.",
        },
      },
    },
    spongeRammer: { bands: LONG_IMPLEMENT_DRAW_BANDS.spongeRammer },
    worm: { bands: LONG_IMPLEMENT_DRAW_BANDS.worm },
    trailHandspike: { bands: LONG_IMPLEMENT_DRAW_BANDS.trailHandspike },
    sling: {
      bands: LONG_IMPLEMENT_DRAW_BANDS.sling,
      limits: { mass, loop: length, knot: length },
    },
    atlatl: {
      bands: LONG_IMPLEMENT_DRAW_BANDS.atlatl,
      limits: { mass, thickness: length },
    },
  };
  return {
    family: "longTool",
    units: LONG_IMPLEMENT_DRAW_UNITS,
    seed,
    fixed: params,
    choices: { kind: { value: kind, options } },
  };
}
