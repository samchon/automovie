import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quotient } from "../authored-measures/quotient";
import { withReference } from "../authored-measures/withReference";
import { GLOVE_FORMS } from "./GLOVE_FORMS";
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
  const {
    kind,
    rules = "official",
    location,
    id,
    stalls: joined,
    hand,
    webStraps,
    colors,
    ...fixed
  } = params;
  const { name, stalls } = GLOVE_FORMS[kind];
  const worn = joined ?? stalls;
  const lengths: ReadonlySet<Dimension> = new Set(
    worn.map(({ length }) => length),
  );
  const absent = FINGERS.filter((length) => !lengths.has(length));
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
        fixed,
        laws: GLOVE_LAWS,
        limits: {
          ...authoredLimits<Dimension>(GLOVE_UNITS, {
            pocketWidth: "The pocket has a width.",
            pocketLength: "The pocket has a length.",
            ...Object.fromEntries(
              [...lengths].map((key) => [key, "The finger has a length."]),
            ),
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
          ...[...lengths].map(reaches),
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
              width: quotient<never>(0.5, worn.length),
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
          kind: { value: kind, options: { fielder: {}, catcher: {} } },
          // The length of a finger that this glove has no stall for is reported.
          stalls: {
            value: "worn",
            options: {
              worn: {},
              absent: {
                limits: authoredLimits<Dimension>(
                  GLOVE_UNITS,
                  Object.fromEntries(
                    absent.map((key) => [key, "Another glove has this finger."]),
                  ),
                ),
              },
            },
          },
        },
      },
      GLOVE_REFERENCE[kind],
    ),
    params,
    { name, stalls: worn },
  );
}
type Dimension = AutoMovieArchetypeGlove.Dimension;

/** The fingers that a glove may have beside its first. */
const FINGERS = ["middleLength", "ringLength", "littleLength"] as const;

type Constraint = IAutoMovieModelConstraint<Dimension>;

/** Every stall ends in a tip past the palm. */
const reaches = (finger: Dimension): Constraint => ({
  terms: { [finger]: 1, fingerRoot: -1, tipLength: -1 },
  minimum: 0,
  reason: "A finger reaches past the palm by more than its tip.",
});
