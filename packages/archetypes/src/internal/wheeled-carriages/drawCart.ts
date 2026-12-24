import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { CART_CONSTRAINTS } from "./CART_CONSTRAINTS";
import { CART_KINDS } from "./CART_KINDS";
import { CART_MODELS } from "./CART_MODELS";
import { CART_UNITS } from "./CART_UNITS";
import { CART_BANDS } from "./CART_BANDS";
import { CART_REFERENCE } from "./CART_REFERENCE";
import type { ICartFigures } from "./ICartFigures";

type Dimension = AutoMovieArchetypeCart.Dimension;
type Params = Omit<AutoMovieArchetypeCart.IParams, "kind">;
type Option = IAutoMovieModelOption<Dimension>;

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
    girth: LENGTH, seatHeight: LENGTH, mass: MASS,
    saddleBehind: { ...LENGTH, maximum: "buttockLength", open: "both" },
    buttockLength: LENGTH, terretX: LENGTH, terretHeight: LENGTH,
    tugHeight: LENGTH, draftHeight: LENGTH,
    halfWidthPerGirth: { ...LENGTH, unit: "", maximum: 0.25, open: "both",
      source: "The closed girth is longer than twice the barrel width." },
    lineGripHeight: LENGTH, lineGripAhead: LENGTH,
    singleTreeAhead: { ...LENGTH, minimum: 0.15,
      source: "The footboard runs from the seat's front edge, 0.15 m ahead of the axle, to the single tree." },
  },
  rickshaw: {
    mass: MASS, seatHeight: LENGTH, gripHeight: LENGTH, gripLength: LENGTH, shaftSpacing: LENGTH,
  },
  carriage: {
    mass: MASS, poleLength: LENGTH, floorHeight: LENGTH, boxHeight: LENGTH,
    seatHeight: { ...LENGTH, minimum: "floorHeight", source: "The seat stands on the body's floor." },
    doorWidth: LENGTH, doorHeight: LENGTH,
    lineGripHeight: LENGTH, lineGripAhead: LENGTH, lineGripSpacing: LENGTH,
  },
  limber: {},
  wagon: {},
  chariot: { withersHeight: LENGTH },
} as const;

/**
 * How far a carriage's front wheel reaches from the pivot it turns about: over
 * its rim's outer face and along to its tread. The width runs over the hubs.
 */
const TURN: NonNullable<IAutoMovieModelDraw<Dimension>["laws"]> = {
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

/** One kind's authored inputs and catalogue, including every candidate row. */
export function drawCart(
  kind: AutoMovieArchetypeCart.Kind,
  params: Params,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  return withReference<Dimension>({
    family: "cart",
    units: CART_UNITS,
    seed,
    fixed: params,
    limits: LIMITS[kind],
    constraints: CART_CONSTRAINTS[kind] ?? [],
    ...(kind === "carriage" ? { laws: TURN } : {}),
    choices: {
      kind: {
        value: kind,
        options: Object.fromEntries(
          CART_KINDS.map((name) => [name, kindOf(name, params)]),
        ),
      },
    },
  }, CART_REFERENCE[kind]);
}

/**
 * One kind's published sizes and catalogue. A kind without read models lets its
 * author state any of its sizes in place of the published one.
 */
function kindOf(kind: AutoMovieArchetypeCart.Kind, params: Params): Option {
  const { figures, castors } = CART_MODELS;
  const models = figures[kind];
  const wheels = castors[kind];
  const { clearance, ...bands } = CART_BANDS[kind];
  return {
    ...(models === undefined ? statedOrPublished<Dimension>(bands, CART_UNITS, params) : { bands }),
    choices: {
      ...(models === undefined && params.model === undefined ? {} : {
        model: {
          value: params.model,
          options: Object.fromEntries(
            Object.entries(models ?? {}).map(([name, row]) => [
              name,
              modelOf(name, row, params, clearance),
            ]),
          ),
        },
      }),
      ...(kind !== "cart" && params.shaft !== undefined
        ? { shaft: { value: params.shaft, options: {} } }
        : {}),
      ...(wheels === undefined && params.castor === undefined ? {} : {
        castor: { value: params.castor, options: optionsOf(wheels ?? {}) },
      }),
    },
  };
}

function modelOf(
  name: string,
  figures: ICartFigures,
  params: Params,
  clearance: NonNullable<Option["bands"]>["clearance"],
): Option {
  const { ranges, shafts } = CART_MODELS;
  const buttock = { dimension: "buttockLength" } as const;
  switch (name) {
    case "multiUse":
      return {
        figures,
        limits: { withersHeight: { ...ranges.multiUse!.withersHeight!, required: true } },
        choices: {
          shaft: { value: params.shaft, options: optionsOf(shafts.multiUse!) },
        },
        laws: {
          clearance: { operator: "-", left: { dimension: "shaftLength" }, right: buttock },
        },
      };
    case "dennettGig":
      return {
        figures,
        bands: { clearance },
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
        figures,
        fixed: params.measurements?.[name],
        limits: { wheelDiameter: LENGTH },
      };
    case "peters":
      return {
        figures,
        fixed: params.measurements?.peters,
        limits: { wheelbase: { ...LENGTH, maximum: "length" } },
      };
    default:
      return { figures };
  }
}

function optionsOf(
  rows: Readonly<Record<string, ICartFigures>>,
): Record<string, Option> {
  return Object.fromEntries(
    Object.entries(rows).map(([name, figures]) => [name, { figures }]),
  );
}
