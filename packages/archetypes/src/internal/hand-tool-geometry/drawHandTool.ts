import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { figuresLeft } from "../authored-measures/figuresLeft";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

import { HAND_TOOL_DEFAULTS } from "./HAND_TOOL_DEFAULTS";
import { HAND_TOOL_DRAW_BANDS } from "./HAND_TOOL_DRAW_BANDS";
import { HAND_TOOL_DRAW_KNIFE_THICKNESS } from "./HAND_TOOL_DRAW_KNIFE_THICKNESS";
import { HAND_TOOL_DRAW_MODELS } from "./HAND_TOOL_DRAW_MODELS";
import { HAND_TOOL_DRAW_UNITS } from "./HAND_TOOL_DRAW_UNITS";
import { HAND_TOOL_TEETH } from "./HAND_TOOL_TEETH";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { HandToolDrawKind } from "./HandToolDrawKind";
import type { HandToolDrawModel } from "./HandToolDrawModel";

type Dimension = HandToolDrawDimension;
type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;
type Laws = Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>;

const length: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  required: true,
  source: "Measure the selected tool in metres.",
};
const mass: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "kg",
  required: true,
  source: "Weigh the complete item in kilograms.",
};

/**
 * The dimensions of a hand tool or a piece of cutlery.
 *
 * A published size gives way to the author's own. A lesser size without either
 * follows a greater one by an authored share.
 */
export function drawHandTool(
  kind: HandToolDrawKind,
  params: Readonly<Partial<Record<HandToolDrawDimension, number>>> & {
    readonly model?: HandToolDrawModel;
    readonly peen?: "claw" | "ball" | "plain";
    readonly teeth?: number;
    readonly tip?: "cross" | "slot";
  },
  seed: number | undefined,
): IAutoMovieModelDraw<HandToolDrawDimension> {
  const grip: Limits = { gripDiameter: length, gripLength: length };

  const laws: Readonly<Record<HandToolDrawKind, Laws>> = {
    hammer: params.peen === "plain"
      ? {}
      : {
          peenLength: scaled(0.35, quantity("headSpan")),
          ...(params.peen === "ball"
            ? { neckDiameter: scaled(0.7, quantity("headHeight")) }
            : {
                clawGap: scaled(0.44, quantity("headWidth")),
                clawThickness: scaled(0.15, quantity("headHeight")),
                clawDrop: scaled(0.45, quantity("headHeight")),
              }),
        },
    saw: {
      toothDepth: scaled(
        0.8 / (params.teeth ?? HAND_TOOL_TEETH),
        quantity("blade"),
      ),
      cheekDiameter: scaled(0.5, quantity("gripDiameter")),
      cheekSpacing: scaled(2 / 3, quantity("bladeWidth")),
    },
    screwdriver: {
      tipLength: scaled(1, quantity("shankDiameter")),
      tipThickness: scaled(0.25, quantity("shankDiameter")),
      // A crossed point narrows; a flat one keeps the shank's width.
      tipWidth: scaled(params.tip === "slot" ? 1 : 0.4, quantity("shankDiameter")),
      tipEdge: scaled(0.6, quantity("tipThickness")),
    },
    spoon: {
      bowlWidth: scaled(1, quantity("bowl")),
      bowlDepth: scaled(0.2, quantity("bowl")),
    },
    fork: { tineLength: scaled(0.75, quantity("blade")) },
    ladle: {
      bowlWidth: scaled(1, quantity("bowl")),
      bowlDepth: scaled(0.5, quantity("bowl")),
      hook: scaled(1.25, quantity("gripDiameter")),
    },
    knife: {
      bladeThickness: scaled(
        HAND_TOOL_DRAW_KNIFE_THICKNESS,
        quantity("bladeWidth"),
      ),
    },
    primingWire: { pointLength: scaled(4, quantity("wire")) },
  };
  // Each row divides one length of the tool among what lies along it.
  const rows: Readonly<
    Record<HandToolDrawKind, readonly IAutoMovieModelConstraint<Dimension>[]>
  > = {
    hammer: params.peen === "ball"
      ? [
          shares(
            "peenLength",
            ["headHeight"],
            "The whole ball stands behind the head.",
          ),
        ]
      : [],
    saw: [],
    screwdriver: [
      shares("length", ["blade"], "The shank leaves a handle of the length."),
    ],
    spoon: [],
    fork: [],
    ladle: [
      shares(
        "length",
        ["bowl", "hook"],
        "Hook and bowl leave a handle of the length.",
      ),
    ],
    knife: [
      shares(
        "blade",
        ["bladeWidth"],
        "The rounded tip leaves a straight edge of the blade.",
      ),
    ],
    primingWire: [
      shares(
        "length",
        ["ring", "pointLength"],
        "Ring and point leave a stem of the length.",
      ),
    ],
  };
  const models = figuresLeft(HAND_TOOL_DRAW_MODELS.knife!, params);

  const bowl: Limits = {
    sheet: below("bowlDepth", "The bowl is deeper than its wall."),
    bowlWidth: length,
    bowlDepth: length,
  };
  // A plain block has no peen, so it reports the length of one.
  const peenLength = below("headSpan", "The striking block is a part of the head.");
  const claw: IAutoMovieModelOption<Dimension> = {
    limits: {
      peenLength,
      clawGap: below("headWidth", "Two arms stand beside the slot of a claw."),
      clawThickness: length,
      clawDrop: { ...length, open: undefined },
    },
  };
  const ball: IAutoMovieModelOption<Dimension> = {
    limits: {
      peenLength,
      neckDiameter: { ...length, maximum: "headHeight", source: "The neck is no thicker than its ball." },
    },
  };
  const options: Record<HandToolDrawKind, IAutoMovieModelOption<HandToolDrawDimension>> = {
    hammer: {
      limits: {
        ...grip, length: { ...length, minimum: "headHeight" }, mass,
        headMass: { ...mass, maximum: "mass", open: "both", source: "Weigh the head without its handle." },
        headHeight: length, headWidth: length, headSpan: length,
      },
      choices: {
        peen: { value: params.peen ?? "claw", options: { claw, ball, plain: {} } },
      },
    },
    saw: { limits: {
      ...grip, length, blade: below("length"), bladeWidth: length, sheet: length, mass,
      toothDepth: below("bladeWidth", "The teeth are cut into the blade."),
      cheekDiameter: { ...length, maximum: "gripDiameter", source: "A cheek runs into the grip." },
      cheekSpacing: below("bladeWidth", "Both cheeks meet the blade's root."),
    } },
    screwdriver: { bands: HAND_TOOL_DRAW_BANDS.screwdriver, limits: {
      ...grip,
      shankDiameter: below("gripDiameter", "The shank enters the handle."),
      tipLength: below("blade", "The point is a part of the shank."),
      tipThickness: below("shankDiameter", "The point's blades are cut from the shank."),
      tipWidth: { ...length, maximum: "shankDiameter", source: "The point is no wider than its shank." },
      tipEdge: { ...length, maximum: "tipThickness", source: "The point's blades thin to their end." },
    } },
    fork: { bands: HAND_TOOL_DRAW_BANDS.fork, limits: {
      ...grip, blade: below("length"), bladeWidth: length, sheet: length,
      tineLength: below("blade", "The tines leave a bridge of the plate."),
    } },
    ladle: { bands: HAND_TOOL_DRAW_BANDS.ladle, limits: {
      ...grip, ...bowl,
      hook: { ...length, minimum: 0, source: "The hook turns round something." },
    } },
    spoon: { limits: {
      ...grip, length, mass, ...bowl,
      bowl: below("length", "The bowl ends a longer spoon."),
    } },
    knife: {
      limits: {
        ...grip,
        length, blade: below("length"), bladeWidth: length, mass,
        bladeThickness: below("bladeWidth", "The blade is thinner than it is wide."),
      },
      choices: models === undefined
        ? undefined
        : { model: { value: params.model, options: models } },
    },
    primingWire: { bands: HAND_TOOL_DRAW_BANDS.primingWire, limits: {
      mass, ring: length,
      wire: below("ring", "The ring is bent from the wire."),
      pointLength: length,
    } },
  };
  return {
    family: "tool",
    units: HAND_TOOL_DRAW_UNITS,
    seed,
    fixed: {
      ...params,
      ...Object.fromEntries(
        Object.entries(HAND_TOOL_DEFAULTS[kind]).filter(
          ([name]) => params[name as Dimension] === undefined,
        ),
      ),
    },
    laws: laws[kind],
    constraints: rows[kind],
    choices: { kind: { value: kind, options } },
  };
}

/** A length below another one of the same tool. */
const below = (
  maximum: Dimension,
  source: string = length.source,
): IAutoMovieModelLimit<Dimension> => ({
  ...length,
  maximum,
  open: "both",
  source,
});

/** Two lengths that share a longer one. */
const shares = (
  whole: Dimension,
  parts: readonly Dimension[],
  reason: string,
): IAutoMovieModelConstraint<Dimension> => ({
  terms: Object.fromEntries([
    [whole, 1],
    ...parts.map((part) => [part, -1] as const),
  ]) as Partial<Record<Dimension, number>>,
  minimum: 0,
  reason,
});
