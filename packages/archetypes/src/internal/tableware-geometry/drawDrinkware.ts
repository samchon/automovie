import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignLimits } from "../authored-measures/foreignLimits";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { withReference } from "../authored-measures/withReference";
import { DRINKWARE_MODELS } from "./DRINKWARE_MODELS";
import { DRINKWARE_REFERENCE } from "./DRINKWARE_REFERENCE";
import { DRINKWARE_UNITS } from "./DRINKWARE_UNITS";

type Dimension = AutoMovieArchetypeDrinkware.Dimension;
type Kind = AutoMovieArchetypeDrinkware.Kind;

/** An upright wall: floor and rim are as wide as the body unless stated. */
const UPRIGHT = {
  floorDiameter: scaled<Dimension>(1, quantity<Dimension>("diameter")),
  rimDiameter: scaled<Dimension>(1, quantity<Dimension>("diameter")),
};

const isUpright = (kind: Kind): boolean => kind === "mug" || kind === "glass";

/** Every size a kind has, whether its author, a maker or a law gives it. */
const sizesOf = (kind: Kind): Dimension[] => [
  "height",
  "diameter",
  "mass",
  ...(Object.keys(DRINKWARE_REFERENCE[kind]) as Dimension[]),
  ...(isUpright(kind) ? (["floorDiameter", "rimDiameter"] as const) : []),
];

const share = (
  source: string,
  open?: "minimum" | "both",
): IAutoMovieModelLimit<Dimension> => ({
  required: true,
  unit: "",
  minimum: 0,
  maximum: 1,
  ...(open === undefined ? {} : { open }),
  source,
});

/** What the parts of a vessel need of one another; a kind without a size skips it. */
const FITS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { diameter: 1, wall: -2 },
    minimum: 0,
    reason: "Vessel walls must fit inside the body diameter.",
  },
  {
    terms: { floorDiameter: 1, wall: -2 },
    minimum: 0,
    reason: "Vessel walls must fit inside the floor's diameter.",
  },
  {
    terms: { rimDiameter: 1, wall: -2 },
    minimum: 0,
    reason: "Vessel walls must fit inside the rim's diameter.",
  },
  {
    terms: { neckDiameter: 1, wall: -2 },
    minimum: 0,
    reason: "Bottle neck walls must fit inside the neck diameter.",
  },
  {
    terms: { diameter: 1, floorDiameter: -1 },
    minimum: 0,
    reason: "A vessel is nowhere wider than its diameter, its floor too.",
  },
  {
    terms: { diameter: 1, rimDiameter: -1 },
    minimum: 0,
    reason: "A vessel is nowhere wider than its diameter, its rim too.",
  },
  {
    terms: { diameter: 1, neckDiameter: -1 },
    minimum: 0,
    reason: "A bottle's shoulder closes to its neck.",
  },
  {
    terms: { height: 1, wall: -2 },
    minimum: 0,
    reason: "The wall stands on the floor.",
  },
  {
    terms: { neckHeight: 1, wall: 2, height: -1 },
    maximum: 0,
    reason: "Bottle neck and wall thickness must fit inside the total height.",
  },
  {
    terms: { wall: 1, stemLength: -1 },
    maximum: 0,
    reason: "Wine glass foot thickness must fit inside the stem length.",
  },
  {
    terms: { stemLength: 1, wall: 2, height: -1 },
    maximum: 0,
    reason: "Wine glass stem and bowl floor must fit inside the total height.",
  },
  {
    terms: { floorDiameter: 1, stemDiameter: -1 },
    minimum: 0,
    reason: "The bowl's floor covers its stem.",
  },
  {
    terms: { baseDiameter: 1, stemDiameter: -1 },
    minimum: 0,
    reason: "The foot is wider than its stem.",
  },
];

/**
 * The dimensions of the drinkware family, the kinds they belong to and a beer
 * bottle's catalogued models.
 *
 * @param level Where the drink's surface stands, or `null` in an empty vessel.
 */
export function drawDrinkware(
  params: AutoMovieArchetypeDrinkware.IParams,
  level: number | null,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { kind } = params;
  const catalogue = DRINKWARE_MODELS.beerBottle!;
  const option = (of: Kind): IAutoMovieModelOption<Dimension> => ({
    limits: foreignLimits<Dimension>(
      DRINKWARE_UNITS,
      sizesOf(kind),
      sizesOf(of),
      `A ${of} has it.`,
    ),
  });
  const bodied: boolean = "belly" in DRINKWARE_REFERENCE[kind];
  return withReference<Dimension>(
    {
      family: "drinkware",
      units: DRINKWARE_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: { ...params, ...(level === null ? {} : { level }) },
      laws: isUpright(kind) ? openLaws<Dimension>(params, UPRIGHT) : {},
      limits: {
        ...(kind === "beerBottle"
          ? {}
          : authoredLimits<Dimension>(DRINKWARE_UNITS, {
              mass: "Weigh the empty vessel.",
            })),
        ...(level === null
          ? statedLimits<Dimension>(params, DRINKWARE_UNITS, {
              fullContents: "Weigh a full charge.",
            })
          : authoredLimits<Dimension>(DRINKWARE_UNITS, {
              fullContents: "Weigh a full charge.",
            })),
        ...(isUpright(kind)
          ? statedLimits<Dimension>(params, DRINKWARE_UNITS, {
              floorDiameter: "The vessel stands on its floor.",
              rimDiameter: "The vessel opens at its rim.",
            })
          : {}),
        ...(params.fill === undefined
          ? {}
          : { fill: share("a share of the capacity, from empty to full") }),
        ...(bodied
          ? {
              belly: share(
                "The body is widest between its floor and its upper end.",
                "both",
              ),
            }
          : {}),
      },
      constraints: FITS,
      choices: {
        kind: {
          value: kind,
          options: {
            mug: option("mug"),
            cup: option("cup"),
            glass: option("glass"),
            wineGlass: option("wineGlass"),
            beerBottle: {
              ...option("beerBottle"),
              choices: {
                model: {
                  value: params.model,
                  options: {
                    // A seed picks a maker's bottle, never the author's own.
                    ...(params.model === "specimen"
                      ? {
                          specimen: {
                            limits: authoredLimits<Dimension>(DRINKWARE_UNITS, {
                              height: "Measure the bottle's height.",
                              diameter: "Measure the bottle's body.",
                              mass: "Weigh the empty bottle.",
                            }),
                          },
                        }
                      : {}),
                    oi30416: { figures: catalogue.oi30416 },
                    oi30242: { figures: catalogue.oi30242 },
                    oi30001: { figures: catalogue.oi30001 },
                    berlinSE330: { figures: catalogue.berlinSE330 },
                  },
                },
              },
            },
            waterBottle: option("waterBottle"),
            wineBottle: option("wineBottle"),
          },
        },
        contents: {
          value: level === null ? "empty" : "drink",
          options: {
            empty: {},
            drink: {
              limits: {
                level: share("The drink stands inside the body.", "minimum"),
              },
            },
          },
        },
      },
    },
    DRINKWARE_REFERENCE[kind],
  );
}
