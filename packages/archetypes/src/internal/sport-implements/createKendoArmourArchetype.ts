import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { openLaws } from "../authored-measures/openLaws";
import { statedLimits } from "../authored-measures/statedLimits";
import { withReference } from "../authored-measures/withReference";
import { KENDO_ARMOUR_LAWS } from "./KENDO_ARMOUR_LAWS";
import { KENDO_ARMOUR_REFERENCE } from "./KENDO_ARMOUR_REFERENCE";
import { KENDO_ARMOUR_UNITS } from "./KENDO_ARMOUR_UNITS";
import { declareKendoArmour } from "./declareKendoArmour";

type Dimension = AutoMovieArchetypeKendoArmour.Dimension;

/** What bounds a piece beside its sizes being above zero. */
interface IBounds {
  readonly limits: Readonly<
    Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>
  >;
  readonly constraints: readonly IAutoMovieModelConstraint<Dimension>[];
}

const hollow = (
  terms: IAutoMovieModelConstraint<Dimension>["terms"],
  room: string,
): IAutoMovieModelConstraint<Dimension> => ({
  terms,
  minimum: 0,
  reason: `The padding leaves room for ${room}.`,
});

const BOUNDS: Readonly<Record<AutoMovieArchetypeKendoArmour.Kind, IBounds>> = {
  men: {
    limits: {
      shoulderSpread: angleLimit(
        0,
        90,
        "A shoulder flap hangs between straight down and level.",
      ),
    },
    constraints: [
      hollow({ width: 1, padThickness: -2 }, "the head's breadth"),
      hollow(
        { depth: 1, grilleBulge: -1, padThickness: -2 },
        "the head's length",
      ),
      {
        terms: {
          height: 1,
          crownHeight: -1,
          grilleHeight: -1,
          barDiameter: -0.5,
        },
        minimum: 0,
        reason: "The throat flap hangs below the grille.",
      },
      {
        terms: { shoulderSpread: 1, shoulderSwing: 1 },
        maximum: 90,
        reason: "A shoulder flap lifts until it is level.",
      },
    ],
  },
  do: {
    limits: {
      chestArc: angleLimit(
        1,
        180,
        "The chest covers a part of the plate's half round.",
      ),
    },
    constraints: [
      hollow({ width: 1, padThickness: -2 }, "the trunk's breadth"),
      hollow({ wrap: 1, padThickness: -1 }, "the trunk's front"),
      {
        terms: { height: 1, plateHeight: -1 },
        minimum: 0,
        reason: "The chest stands on the plate.",
      },
    ],
  },
  kote: {
    limits: {
      thumbSpread: angleLimit(
        0,
        90,
        "The thumb points between the fingers' way and square to it.",
      ),
      thumbGap: angleLimit(
        1,
        179,
        "The thumb's opening takes less than half the mitten.",
      ),
    },
    constraints: [
      hollow({ width: 1, padThickness: -2 }, "the hand's breadth"),
      hollow({ depth: 1, padThickness: -2 }, "the hand's thickness"),
      hollow({ cuffDiameter: 1, padThickness: -2 }, "the forearm"),
      hollow({ thumbDiameter: 1, padThickness: -2 }, "the thumb"),
      hollow({ thumbLength: 1, padThickness: -1 }, "the thumb's length"),
      {
        terms: {
          height: 1,
          cuffLength: -1,
          thumbDiameter: -1,
          padThickness: -1,
        },
        minimum: 0,
        reason: "The mitten closes over the fingers above the thumb's opening.",
      },
      {
        terms: { cuffLength: 1, strikeReach: -1 },
        minimum: 0,
        reason: "The struck wrist lies on the cuff.",
      },
    ],
  },
  tare: {
    limits: {
      beltTurn: angleLimit(
        0,
        90,
        "A side of the belt turns at most back along the hip.",
      ),
    },
    constraints: [
      hollow(
        { depth: 1, padThickness: -1 },
        "the abdomen behind the rear flaps",
      ),
      {
        terms: { width: 1, flapWidth: -3 },
        minimum: 0,
        reason: "The three front flaps hang side by side along the belt.",
      },
    ],
  },
};

/** Declare one piece of kendo armour. */
export function createKendoArmourArchetype(
  params: AutoMovieArchetypeKendoArmour.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKendoArmour.Affordance,
  Dimension
> {
  const { kind } = params;
  const laws = KENDO_ARMOUR_LAWS[kind];
  // Each piece names its own sizes, so that a size of another one is reported.
  const option = (
    piece: AutoMovieArchetypeKendoArmour.Kind,
  ): IAutoMovieModelOption<Dimension> =>
    piece === kind
      ? { laws: openLaws<Dimension>(params, laws) }
      : {
          laws: KENDO_ARMOUR_LAWS[piece],
          limits: authoredLimits<Dimension>(
            KENDO_ARMOUR_UNITS,
            Object.fromEntries(
              Object.keys(KENDO_ARMOUR_REFERENCE[piece]).map((key) => [
                key,
                `The ${piece} has a ${key}.`,
              ]),
            ),
          ),
        };
  const { limits, constraints } = BOUNDS[kind];
  return declareKendoArmour(
    withReference<Dimension>(
      {
        family: "kendoArmour",
        units: KENDO_ARMOUR_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(KENDO_ARMOUR_UNITS, {
            width: "Measured width of the selected equipment",
            height: "Measured height of the selected equipment",
            depth: "Measured depth of the selected equipment",
            mass: "Measured mass of the selected equipment",
            padThickness: "Measured padding of the selected equipment",
          }),
          ...statedLimits<Dimension>(
            params,
            KENDO_ARMOUR_UNITS,
            Object.fromEntries(
              Object.keys(laws).map((key) => [key, `The piece has a ${key}.`]),
            ),
          ),
          ...limits,
        },
        constraints,
        choices: {
          kind: {
            value: kind,
            options: {
              men: option("men"),
              do: option("do"),
              kote: option("kote"),
              tare: option("tare"),
            },
          },
        },
      },
      KENDO_ARMOUR_REFERENCE[kind],
    ),
    params,
  );
}
