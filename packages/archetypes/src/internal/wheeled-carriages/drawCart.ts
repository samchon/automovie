import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenLimits } from "../authored-measures/specimenLimits";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { CART_BANDS } from "./CART_BANDS";
import { CART_CONSTRAINTS } from "./CART_CONSTRAINTS";
import { CART_KINDS } from "./CART_KINDS";
import { CART_MODELS } from "./CART_MODELS";
import { CART_REFERENCE } from "./CART_REFERENCE";
import { CART_UNITS } from "./CART_UNITS";
import type { ICartFigures } from "./ICartFigures";

type Dimension = AutoMovieArchetypeCart.Dimension;
type Params = Omit<AutoMovieArchetypeCart.IParams, "kind">;
type Option = IAutoMovieModelOption<Dimension>;
type Laws = NonNullable<IAutoMovieModelDraw<Dimension>["laws"]>;
type Law = IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const LENGTH: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  open: "minimum",
  maximum: null,
  unit: "m",
  source: "Measure the carrier or its fitted equipment in metres.",
};
const MASS: IAutoMovieModelLimit<Dimension> = {
  ...LENGTH,
  unit: "kg",
  source: "Weigh the empty carrier in kilograms.",
};
const LIMITS = {
  trolley: {},
  wheelbarrow: {},
  cart: {
    girth: LENGTH,
    seatHeight: LENGTH,
    mass: MASS,
    saddleBehind: { ...LENGTH, maximum: "buttockLength", open: "both" },
    buttockLength: LENGTH,
    terretX: LENGTH,
    terretHeight: LENGTH,
    tugHeight: LENGTH,
    draftHeight: LENGTH,
    halfWidthPerGirth: {
      ...LENGTH,
      unit: "",
      maximum: 0.25,
      open: "both",
      source: "The closed girth is longer than twice the barrel width.",
    },
    lineGripHeight: LENGTH,
    lineGripAhead: LENGTH,
    singleTreeAhead: {
      ...LENGTH,
      minimum: 0.15,
      source: "The footboard runs from the seat's front edge, 0.15 m ahead of the axle, to the single tree.",
    },
  },
  rickshaw: {
    mass: MASS,
    seatHeight: LENGTH,
    gripHeight: LENGTH,
    gripLength: LENGTH,
    shaftSpacing: LENGTH,
  },
  carriage: {
    mass: MASS,
    poleLength: LENGTH,
    floorHeight: LENGTH,
    boxHeight: LENGTH,
    seatHeight: {
      ...LENGTH,
      minimum: "floorHeight",
      source: "The seat stands on the body's floor.",
    },
    doorWidth: LENGTH,
    doorHeight: LENGTH,
    lineGripHeight: LENGTH,
    lineGripAhead: LENGTH,
    lineGripSpacing: LENGTH,
  },
  limber: {},
  wagon: {},
  chariot: { withersHeight: LENGTH },
} as const;

/**
 * How far a carriage's front wheel reaches from the pivot it turns about: over
 * its rim's outer face and along to its tread. The width runs over the hubs.
 */
const TURN: Laws = {
  turnAcross: scaled(
    0.5,
    sum(
      difference(quantity<Dimension>("width"), quantity<Dimension>("hubLength")),
      quantity<Dimension>("wheelWidth"),
    ),
  ),
  turnAlong: scaled(0.5, quantity<Dimension>("frontWheelDiameter")),
  turnReach: { type: "distance", offsets: ["turnAcross", "turnAlong"] },
};

/**
 * How far a front corner of the body over a four-wheeler's pole lies from the
 * hinge of that pole, across, along, up and straight.
 *
 * @param across Half the width of the body's lower front edge.
 * @param ahead That edge ahead of the front axle.
 * @param under That edge above the ground.
 */
function noseOf(across: Law, ahead: Law, under: Law): Laws {
  return {
    noseAcross: across,
    noseAlong: difference(ahead, quantity<Dimension>("poleHitch")),
    noseRise: difference(
      under,
      scaled(0.5, quantity<Dimension>("frontWheelDiameter")),
    ),
    noseReach: {
      type: "distance",
      offsets: ["noseAcross", "noseAlong", "noseRise"],
    },
  };
}

/** What follows from a kind's other dimensions. */
const LAWS: Readonly<Partial<Record<AutoMovieArchetypeCart.Kind, Laws>>> = {
  // The bed's floor and its front board.
  wagon: noseOf(
    sum(scaled(0.5, quantity<Dimension>("width")), quantity<Dimension>("board")),
    sum(
      scaled(0.5, difference(quantity<Dimension>("length"), quantity<Dimension>("wheelbase"))),
      quantity<Dimension>("board"),
    ),
    difference(
      sum(scaled(0.5, quantity<Dimension>("wheelDiameter")), quantity<Dimension>("bedRise")),
      quantity<Dimension>("floorBoard"),
    ),
  ),
  // The driver's footboard, whose front end closes the carriage's length.
  carriage: {
    ...TURN,
    ...noseOf(
      difference(
        scaled(0.5, quantity<Dimension>("width")),
        sum(
          sum(quantity<Dimension>("hubLength"), quantity<Dimension>("hubGap")),
          quantity<Dimension>("benchGap"),
        ),
      ),
      difference(
        difference(quantity<Dimension>("length"), quantity<Dimension>("wheelbase")),
        scaled(0.5, quantity<Dimension>("wheelDiameter")),
      ),
      difference(
        difference(quantity<Dimension>("boxHeight"), quantity<Dimension>("footDrop")),
        quantity<Dimension>("footboard"),
      ),
    ),
  },
};

/** Whether a harness holds the carrier's shafts along a horse of stated measures. */
function isHarnessed(kind: AutoMovieArchetypeCart.Kind): boolean {
  return "buttockLength" in LIMITS[kind];
}

/** One kind's authored inputs and catalogue, including every candidate row. */
export function drawCart(
  kind: AutoMovieArchetypeCart.Kind,
  params: Params,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  return withReference<Dimension>(
    {
      family: "cart",
      units: CART_UNITS,
      seed,
      fixed: params,
      limits: LIMITS[kind],
      constraints: CART_CONSTRAINTS[kind] ?? [],
      ...(LAWS[kind] === undefined ? {} : { laws: LAWS[kind] }),
      choices: {
        kind: {
          value: kind,
          options: Object.fromEntries(
            CART_KINDS.map((name) => [name, kindOf(name, params)]),
          ),
        },
      },
    },
    CART_REFERENCE[kind],
  );
}

/**
 * One kind's published sizes and catalogue. A kind with read models also takes a
 * specimen, whose author states what a read model would give.
 */
function kindOf(kind: AutoMovieArchetypeCart.Kind, params: Params): Option {
  const { figures, castors } = CART_MODELS;
  const models = figures[kind];
  const wheels = castors[kind];
  const { clearance, ...bands } = CART_BANDS[kind];
  return {
    ...(models === undefined ? { bands } : {}),
    choices: {
      ...(models === undefined && params.model === undefined ? {} : {
        model: {
          value: params.model,
          options: models === undefined ? {} : {
            ...Object.fromEntries(
              Object.entries(models).map(([name, row]) => [
                name,
                modelOf(name, { figures: row, bands }, params, clearance),
              ]),
            ),
            specimen: specimenOf(kind, Object.values(models), params),
          },
        },
      }),
      ...(!isHarnessed(kind) && params.shaft !== undefined
        ? { shaft: { value: params.shaft, options: {} } }
        : {}),
      ...(wheels === undefined && params.castor === undefined ? {} : {
        castor: { value: params.castor, options: optionsOf(wheels ?? {}) },
      }),
    },
  };
}

/**
 * A carrier of no read model. Shafts that a harness holds are stated by their
 * length or by the room they leave behind the horse, and the other of the two
 * follows.
 */
function specimenOf(
  kind: AutoMovieArchetypeCart.Kind,
  models: readonly ICartFigures[],
  params: Params,
): Option {
  const limits = specimenLimits<Dimension>(
    [...models, CART_BANDS[kind]],
    CART_UNITS,
    [...Object.keys(LIMITS[kind]), "clearance"],
  );
  if (!isHarnessed(kind)) return { limits };
  const buttock = quantity<Dimension>("buttockLength");
  const byShafts: boolean = params.shaftLength !== undefined;
  return {
    limits: { ...limits, withersHeight: LENGTH, [byShafts ? "shaftLength" : "clearance"]: LENGTH },
    laws: byShafts
      ? { clearance: difference(quantity<Dimension>("shaftLength"), buttock) }
      : { shaftLength: sum(buttock, quantity<Dimension>("clearance")) },
    ...(params.shaft === undefined ? {} : {
      choices: { shaft: { value: params.shaft, options: {} } },
    }),
  };
}

function modelOf(
  name: string,
  read: Pick<Option, "figures" | "bands">,
  params: Params,
  clearance: NonNullable<Option["bands"]>["clearance"],
): Option {
  const { ranges, shafts } = CART_MODELS;
  const buttock = { dimension: "buttockLength" } as const;
  switch (name) {
    case "multiUse":
      return {
        ...read,
        limits: {
          withersHeight: { ...ranges.multiUse!.withersHeight!, required: true },
        },
        choices: {
          shaft: { value: params.shaft, options: optionsOf(shafts.multiUse!) },
        },
        laws: {
          clearance: {
            operator: "-",
            left: { dimension: "shaftLength" },
            right: buttock,
          },
        },
      };
    case "dennettGig":
      return {
        ...read,
        bands: { ...read.bands, clearance },
        fixed: params.measurements?.dennettGig,
        limits: { withersHeight: LENGTH, track: { ...LENGTH, maximum: 6 * AutoMovieArchetypeUnits.FOOT,
          source: "Wheel centres inside the 6 ft overall width, https://www.thecarriagefoundation.org.uk/item/dennett-gig" } },
        ...(params.shaft === undefined ? {} : {
          choices: { shaft: { value: params.shaft, options: {} } },
        }),
        laws: {
          shaftLength: { operator: "+", left: buttock, right: { dimension: "clearance" } },
        },
      };
    case "edo90360001":
    case "powerhouse245268":
      return {
        ...read,
        fixed: params.measurements?.[name],
        limits: { wheelDiameter: LENGTH },
      };
    case "peters":
      return {
        ...read,
        fixed: params.measurements?.peters,
        limits: { wheelbase: { ...LENGTH, maximum: "length" } },
      };
    default:
      return read;
  }
}

function optionsOf(
  rows: Readonly<Record<string, ICartFigures>>,
): Record<string, Option> {
  return Object.fromEntries(
    Object.entries(rows).map(([name, figures]) => [name, { figures }]),
  );
}
