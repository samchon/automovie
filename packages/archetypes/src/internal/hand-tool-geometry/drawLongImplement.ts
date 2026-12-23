import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { ATLATL_SPUR } from "./ATLATL_SPUR";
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
  // An author's own thrower replaces the published specimen size by size.
  const thrower = (of: "sling" | "atlatl") =>
    statedOrPublished<LongImplementDrawDimension>(
      LONG_IMPLEMENT_DRAW_BANDS[of],
      LONG_IMPLEMENT_DRAW_UNITS,
      params,
    );
  const sling = thrower("sling");
  const atlatl = thrower("atlatl");
  const lines: Partial<
    Record<LongImplementDrawKind, IAutoMovieModelDraw<LongImplementDrawDimension>["constraints"]>
  > = {
    atlatl: [
      {
        // The length is the handle, the shaft and the spur's setback in one line.
        terms: { length: 1, gripSetback: -1, spurSetback: -1 },
        minimum: 0,
        reason: "The spur stands beyond the handle.",
      },
    ],
    sling: [
      {
        // Laid out, the length is one cord, the pouch and the other cord.
        terms: { length: 1, pouchLength: -2 },
        minimum: 0,
        reason: "Each cord reaches from its end of the pouch to above the middle.",
      },
    ],
  };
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
      bands: sling.bands,
      limits: { ...sling.limits, mass, loop: length, knot: length },
    },
    atlatl: {
      bands: atlatl.bands,
      limits: {
        ...atlatl.limits,
        mass,
        thickness: length,
        spurRise: length,
        spurLength: { ...length, maximum: "spurSetback", source: "The spur ends on the shaft." },
        spurWidth: { ...length, maximum: "width", source: "The spur stands on the shaft." },
      },
    },
  };
  return {
    family: "longTool",
    units: LONG_IMPLEMENT_DRAW_UNITS,
    seed,
    fixed: kind === "atlatl" ? { ...ATLATL_SPUR, ...params } : params,
    choices: { kind: { value: kind, options } },
    constraints: lines[kind],
  };
}
