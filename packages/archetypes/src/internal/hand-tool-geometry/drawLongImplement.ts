import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { figuresLeft } from "../authored-measures/figuresLeft";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { LONG_IMPLEMENT_DRAW_BANDS } from "./LONG_IMPLEMENT_DRAW_BANDS";
import { LONG_IMPLEMENT_DRAW_MODELS } from "./LONG_IMPLEMENT_DRAW_MODELS";
import { LONG_IMPLEMENT_DRAW_UNITS } from "./LONG_IMPLEMENT_DRAW_UNITS";
import { LONG_IMPLEMENT_REFERENCE } from "./LONG_IMPLEMENT_REFERENCE";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";
import type { LongImplementDrawModel } from "./LongImplementDrawModel";

type Dimension = LongImplementDrawDimension;
type Limit = IAutoMovieModelLimit<Dimension>;
type Limits = Partial<Record<Dimension, Limit>>;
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
  broom: [
    leaves(
      "headDepth",
      { tuftPitch: 3, tuft: 1 },
      "Four rows of tufts stand under the block.",
    ),
    leaves("tuftPitch", { tuft: 1 }, "The tufts stand side by side."),
  ],
  mop: [
    leaves(
      "lowerGripHeight",
      { headHeight: 1, crossHeight: 1, crossSize: 0.5 },
      "The lower hand holds the shaft above the pad's joint.",
    ),
    leaves(
      "crossHeight",
      { footHeight: 1, crossSize: 0.5 },
      "The cross turns above its foot.",
    ),
  ],
  shovel: [
    leaves(
      "length",
      { bladeHeight: 1, gripHeight: 1 },
      "Blade and D grip leave a shaft of the length.",
    ),
    leaves("crossbar", { shaftDiameter: 2 }, "A hand's bar spans the yoke."),
    leaves("crossbar", { armThickness: 2 }, "The yoke's arms leave room for a hand."),
    leaves(
      "gripHeight",
      { barDiameter: 1, forkHeight: 1 },
      "The yoke's arms rise above its fork.",
    ),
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
    leaves("headLength", { cheekLength: 1 }, "The head thins beyond its cheeks."),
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

/** Sizes that follow the others by an estimated share until their author states them. */
const LAWS: Readonly<
  Partial<Record<LongImplementDrawKind, IAutoMovieModelDraw<Dimension>["laws"]>>
> = {
  broom: {
    // Bristles whose length nobody states take most of the head.
    bristle: scaled(0.65, quantity("headHeight")),
    tuft: scaled(0.18, quantity("headDepth")),
    tuftPitch: scaled(0.24, quantity("headDepth")),
  },
  mop: {
    crossSize: scaled(0.8, quantity("shaftDiameter")),
    crossHeight: scaled(1, quantity("shaftDiameter")),
    footWidth: scaled(1.6, quantity("shaftDiameter")),
    // Low enough for the shaft to lie down beside it.
    footHeight: scaled(0.45, quantity("shaftDiameter")),
  },
  shovel: {
    forkHeight: scaled(
      0.3,
      difference(quantity("gripHeight"), quantity("barDiameter")),
    ),
    armThickness: scaled(0.4, quantity("shaftDiameter")),
    armDepth: scaled(0.5, quantity("shaftDiameter")),
    barDiameter: scaled(1, quantity("shaftDiameter")),
  },
  forestAxe: { cheekLength: scaled(0.35, quantity("headLength")) },
};

/**
 * The dimensions of a long implement.
 *
 * A published size gives way to the author's own, and a size nobody published
 * keeps an estimated reference until the author states another. A fishing rod
 * may be one of Daiwa's Ninja X spinning rods whole.
 */
export function drawLongImplement(
  kind: LongImplementDrawKind,
  params: Readonly<Partial<Record<LongImplementDrawDimension, number>>> & {
    readonly model?: LongImplementDrawModel;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<LongImplementDrawDimension> {
  const ground = { length, mass, width: length, shaftDiameter: length };
  // A swept tool's hands stand on the clear shaft above its head.
  const swept: Limits = {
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
  const tufts: Limits = { tuft: length, tuftPitch: length };
  const rods = figuresLeft<keyof typeof LONG_IMPLEMENT_DRAW_MODELS.fishingRod, Dimension>(
    LONG_IMPLEMENT_DRAW_MODELS.fishingRod,
    params,
  );

  const options: Record<LongImplementDrawKind, IAutoMovieModelOption<Dimension>> = {
    broom: {
      limits: {
        ...swept,
        ...tufts,
        ...(params.bristle === undefined ? {} : { bristle }),
      },
    },
    mop: {
      limits: {
        ...swept,
        crossSize: length,
        crossHeight: length,
        footWidth: length,
        footHeight: length,
      },
    },
    shovel: {
      limits: {
        ...ground,
        shaftDiameter: { ...length, maximum: "gripHeight", open: "both" },
        crossbar: length,
        forkHeight: length,
        armThickness: length,
        armDepth: length,
        barDiameter: { ...length, maximum: "gripHeight", open: "both" },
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
      bands: LONG_IMPLEMENT_DRAW_BANDS.forestAxe,
      limits: {
        pollInset: {
          required: true,
          minimum: 0,
          maximum: "headLength",
          open: "maximum",
          unit: "m",
          source: "Measure from the poll to the back of the hickory handle.",
        },
        bow: {
          ...length,
          open: undefined,
          source: "Measure how far the handle's middle stands off a straight edge.",
        },
        cheekLength: length,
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
      limits: {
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
      fixed: params,
      choices: { kind: { value: kind, options } },
      constraints: ROWS[kind],
      laws: LAWS[kind],
    },
    LONG_IMPLEMENT_REFERENCE[kind] ?? {},
  );
}
