import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { figuresLeft } from "../authored-measures/figuresLeft";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { ATLATL_SPUR } from "./ATLATL_SPUR";
import { LONG_IMPLEMENT_DRAW_BANDS } from "./LONG_IMPLEMENT_DRAW_BANDS";
import { LONG_IMPLEMENT_DRAW_MODELS } from "./LONG_IMPLEMENT_DRAW_MODELS";
import { LONG_IMPLEMENT_DRAW_UNITS } from "./LONG_IMPLEMENT_DRAW_UNITS";
import { LONG_IMPLEMENT_REFERENCE } from "./LONG_IMPLEMENT_REFERENCE";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";
import type { LongImplementDrawModel } from "./LongImplementDrawModel";

type Dimension = LongImplementDrawDimension;
type Limit = IAutoMovieModelLimit<Dimension>;
type Row = IAutoMovieModelConstraint<Dimension>;

const length: Limit = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  required: true,
  source: "Measure this implement in metres.",
};
const mass: Limit = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "kg",
  required: true,
  source: "Weigh the complete implement.",
};

/** What one size leaves after others that lie along or beside it. */
const leaves = (
  whole: Dimension,
  taken: Readonly<Partial<Record<Dimension, number>>>,
  reason: string,
): Row => ({
  terms: Object.fromEntries([
    [whole, 1],
    ...Object.entries(taken).map(([name, times]) => [name, -times] as const),
  ]) as Partial<Record<Dimension, number>>,
  minimum: 0,
  reason,
});

/** The rows that divide one length or order the widths of one profile. */
const ROWS: Readonly<Partial<Record<LongImplementDrawKind, readonly Row[]>>> = {
  mop: [
    leaves(
      "lowerGripHeight",
      { headHeight: 1, shaftDiameter: 1.4 },
      "The lower hand holds the shaft above the pad's joint.",
    ),
  ],
  shovel: [
    leaves(
      "length",
      { bladeHeight: 1, gripHeight: 1 },
      "Blade and D grip leave a shaft of the length.",
    ),
    leaves("crossbar", { shaftDiameter: 2 }, "A hand's bar spans the yoke."),
  ],
  fishingRod: [
    leaves("length", { gripLength: 1 }, "The blank stands out of its handle."),
    leaves("shaftDiameter", { blankDiameter: 1 }, "The handle holds the blank."),
  ],
  forestAxe: [
    leaves(
      "headThickness",
      { bitThickness: 1 },
      "The bit is ground thinner than the poll.",
    ),
  ],
  spongeRammer: [
    leaves(
      "length",
      { rammerLength: 1, spongeLength: 1 },
      "The two heads leave a staff of the length.",
    ),
    leaves("rammerDiameter", { neckDiameter: 1 }, "The rammer head has a neck."),
  ],
  worm: [
    leaves("length", { ironLength: 1 }, "The iron leaves a staff of the length."),
    leaves(
      "ironLength",
      { socketLength: 1, branchDiameter: 3 },
      "The branches stand below the socket.",
    ),
    leaves(
      "coilDiameter",
      { branchDiameter: 2 },
      "The two branches wind round an open middle.",
    ),
    leaves("mass", { ironMass: 1 }, "The staff has a weight of its own."),
  ],
  trailHandspike: [
    leaves("length", { footLength: 1 }, "The foot leaves a lever of the length."),
    leaves("footLength", { stopHeight: 1 }, "The stop passes through the foot."),
  ],
  atlatl: [
    // The length is the handle, the shaft and the spur's setback in one line.
    leaves(
      "length",
      { gripSetback: 1, spurSetback: 1 },
      "The spur stands beyond the handle.",
    ),
  ],
  sling: [
    // Laid out, the length is one cord, the pouch and the other cord.
    leaves(
      "length",
      { pouchLength: 2 },
      "Each cord reaches from its end of the pouch to above the middle.",
    ),
  ],
};

/**
 * The dimensions of a long implement.
 *
 * A published size gives way to the author's own, and a size nobody published
 * keeps an authored reference until the author states another. A fishing rod may
 * be one of Daiwa's Ninja X spinning rods whole.
 */
export function drawLongImplement(
  kind: LongImplementDrawKind,
  params: Readonly<Partial<Record<LongImplementDrawDimension, number>>> & {
    readonly model?: LongImplementDrawModel;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<LongImplementDrawDimension> {
  const published = (of: LongImplementDrawKind) =>
    statedOrPublished<Dimension>(
      LONG_IMPLEMENT_DRAW_BANDS[of],
      LONG_IMPLEMENT_DRAW_UNITS,
      params,
    );
  const ground = { length, mass, width: length, shaftDiameter: length };
  // A swept tool's hands stand on the clear shaft above its head.
  const swept: Partial<Record<Dimension, Limit>> = {
    ...ground,
    length: { ...length, minimum: "headHeight" },
    upperGripHeight: {
      ...length,
      minimum: "lowerGripHeight",
      maximum: "length",
      open: "both",
    },
    lowerGripHeight: { ...length, minimum: "headHeight" },
  };
  const bristle: Limit = {
    ...length,
    maximum: "headHeight",
    open: "both",
    source: "The bristles stand in a block.",
  };
  const rods = figuresLeft(LONG_IMPLEMENT_DRAW_MODELS.fishingRod!, params);
  const sling = published("sling");
  const atlatl = published("atlatl");
  const forestAxe = published("forestAxe");
  const options: Record<LongImplementDrawKind, IAutoMovieModelOption<Dimension>> = {
    broom: {
      limits: params.bristle === undefined ? swept : { ...swept, bristle },
    },
    mop: { limits: swept },
    shovel: {
      limits: {
        ...ground,
        shaftDiameter: { ...length, maximum: "gripHeight", open: "both" },
        crossbar: length,
      },
    },
    fishingRod: {
      limits: {
        shaftDiameter: length,
        ...(params.length === undefined ? {} : { length }),
        ...(params.mass === undefined ? {} : { mass }),
      },
      choices: rods === undefined
        ? undefined
        : { model: { value: params.model, options: rods } },
    },
    forestAxe: {
      bands: forestAxe.bands,
      limits: {
        ...forestAxe.limits,
        pollInset: {
          required: true,
          minimum: 0,
          maximum: "headLength",
          open: "maximum",
          unit: "m",
          source: "Measure from the poll to the back of the hickory handle.",
        },
      },
    },
    spongeRammer: published("spongeRammer"),
    worm: published("worm"),
    trailHandspike: published("trailHandspike"),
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
        spurLength: {
          ...length,
          maximum: "spurSetback",
          source: "The spur ends on the shaft.",
        },
        spurWidth: {
          ...length,
          maximum: "width",
          source: "The spur stands on the shaft.",
        },
      },
    },
  };
  return withReference<Dimension>(
    {
      family: "longTool",
      units: LONG_IMPLEMENT_DRAW_UNITS,
      seed,
      fixed: kind === "atlatl" ? { ...ATLATL_SPUR, ...params } : params,
      laws: kind === "broom"
        ? openLaws<Dimension>(params, {
            bristle: scaled(0.65, quantity("headHeight")),
          })
        : {},
      choices: { kind: { value: kind, options } },
      constraints: ROWS[kind],
    },
    LONG_IMPLEMENT_REFERENCE[kind] ?? {},
  );
}
