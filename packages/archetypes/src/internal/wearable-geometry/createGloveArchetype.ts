import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { openLaws } from "../authored-measures/openLaws";
import { statedLimits } from "../authored-measures/statedLimits";
import { withReference } from "../authored-measures/withReference";
import { GLOVE_LAWS } from "./GLOVE_LAWS";
import { GLOVE_REFERENCE } from "./GLOVE_REFERENCE";
import { GLOVE_RULES } from "./GLOVE_RULES";
import { GLOVE_UNITS } from "./GLOVE_UNITS";
import { declareGlove } from "./declareGlove";

/**
 * Declare a fielder's glove or a catcher's mitt, within the baseball rules or
 * free of them.
 */
export function createGloveArchetype(
  params: AutoMovieArchetypeGlove.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeGlove.Affordance, Dimension> {
  const { kind, rules = "official" } = params;
  const bounded: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> =
    {};
  if (rules === "official")
    for (const [key, { greatest, source }] of Object.entries(GLOVE_RULES[kind]))
      bounded[key as Dimension] = {
        required: true,
        minimum: 0,
        maximum: greatest,
        open: "minimum",
        unit: "m",
        source,
      };
  return declareGlove(
    withReference<Dimension>(
      {
        family: "glove",
        units: GLOVE_UNITS,
        seed,
        fixed: params,
        laws: openLaws<Dimension>(params, GLOVE_LAWS),
        limits: {
          ...statedLimits<Dimension>(params, GLOVE_UNITS, {
            pocketWidth: "The pocket has a width.",
            pocketLength: "The pocket has a length.",
          }),
          thickness: authoredLimit(
            "m",
            "Measure the closed glove on its back.",
          ),
          mass: authoredLimit("kg", "Weigh the finished item in kilograms."),
          width: authoredLimit(
            "m",
            "Measure across the mitt. OBR 3.04 limits circumference, which does not determine width.",
          ),
          tipShare: {
            required: true,
            minimum: 0,
            maximum: 1,
            open: "minimum",
            unit: "",
            source: "A stall's end is at most as large as its root.",
          },
          foldAngle: {
            required: true,
            minimum: 0,
            maximum: 180,
            open: "minimum",
            unit: "degrees",
            source: "A glove folded by 180 degrees is shut.",
          },
          ...bounded,
        },
        constraints: [
          reaches("length"),
          ...(kind === "fielder"
            ? [
                reaches("middleLength"),
                reaches("ringLength"),
                reaches("littleLength"),
              ]
            : []),
          {
            terms: {
              thumbLength: 1,
              heelLength: -1,
              tipLength: -1,
              webDepth: -1,
            },
            minimum: 0,
            reason: "The web is sewn to the thumb below its tip.",
          },
          {
            terms: { fingerRoot: 1, heelLength: -1 },
            minimum: 0,
            reason: "The crotch lies below the fingers' roots.",
          },
          {
            terms: { fingerRoot: 1, strapWidth: -1, backOpening: -1 },
            minimum: 0,
            reason: "The back begins past the strap and its opening.",
          },
          {
            terms: { thickness: 0.25, leather: -1, corner: -1 },
            minimum: 0,
            reason: "A layer holds two leathers and the room between them.",
          },
          {
            terms: { thumbWidth: 0.5, leather: -1, corner: -1 },
            minimum: 0,
            reason: "The thumb's stall is hollow.",
          },
          {
            terms: {
              width: kind === "fielder" ? 1 / 8 : 1 / 2,
              leather: -1,
              corner: -1,
            },
            minimum: 0,
            reason: "A finger's stall is hollow.",
          },
          {
            terms: { leather: 1, webThickness: -1 },
            minimum: 0,
            reason: "The web is sewn into the leather's own thickness.",
          },
        ],
        choices: {
          kind: {
            value: kind,
            options: {
              // A mitt has no single fingers to measure.
              fielder:
                kind === "fielder"
                  ? {}
                  : {
                      limits: authoredLimits<Dimension>(GLOVE_UNITS, {
                        middleLength: "A fielder's glove has a second finger.",
                        ringLength: "A fielder's glove has a third finger.",
                        littleLength: "A fielder's glove has a fourth finger.",
                      }),
                    },
              catcher: {},
            },
          },
        },
      },
      GLOVE_REFERENCE[kind],
    ),
    params,
  );
}
type Dimension = AutoMovieArchetypeGlove.Dimension;

type Constraint = IAutoMovieModelConstraint<Dimension>;

/** Every stall ends in a tip past the palm. */
const reaches = (finger: Dimension): Constraint => ({
  terms: { [finger]: 1, fingerRoot: -1, tipLength: -1 },
  minimum: 0,
  reason: "A finger reaches past the palm by more than its tip.",
});
