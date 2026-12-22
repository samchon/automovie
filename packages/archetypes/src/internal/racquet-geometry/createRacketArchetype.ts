import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { RACKET_FIP_SOURCE } from "./RACKET_FIP_SOURCE";
import { TENNIS_RACKET_HEAD_STRING_GAUGE } from "./TENNIS_RACKET_HEAD_STRING_GAUGE";
import { TENNIS_RACKET_HEAD_STRING_SEAT_LENGTH } from "./TENNIS_RACKET_HEAD_STRING_SEAT_LENGTH";
import { RACKET_BANDS } from "./RACKET_BANDS";
import { RACKET_UNITS } from "./RACKET_UNITS";
import { declareRacket } from "./declareRacket";

/** Declare a racket or a table tennis bat. */
export function createRacketArchetype(
  params: AutoMovieArchetypeRacket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRacket.Affordance, AutoMovieArchetypeRacket.Dimension> {
  return declareRacket(params, {
    family: "racket",
    units: RACKET_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          tennis: {
            bands: RACKET_BANDS.tennis,
            laws: { headWidth: tennisHead("across"), headLength: tennisHead("along") },
            limits: {
              handleLength: LENGTH,
              thickness: { ...LENGTH, minimum: 2 * TENNIS_RACKET_HEAD_STRING_GAUGE },
              neckRadius: LENGTH,
              rimWidth: { ...LENGTH, minimum: TENNIS_RACKET_HEAD_STRING_SEAT_LENGTH },
            },
          },
          badminton: {
            bands: RACKET_BANDS.badminton,
            limits: { handleLength: LENGTH, thickness: LENGTH },
          },
          squash: {
            limits: {
              length: LENGTH, headWidth: LENGTH, headLength: LENGTH,
              handleLength: LENGTH, gripDiameter: LENGTH, thickness: LENGTH,
              mass: MASS,
            },
          },
          tableTennis: {
            bands: RACKET_BANDS.tableTennis,
            limits: { mass: MASS, thickness: LENGTH },
          },
          padel: {
            bands: RACKET_BANDS.padel,
            limits: {
              headWidth: { ...LENGTH, maximum: 0.26, source: RACKET_FIP_SOURCE },
              headLength: LENGTH,
              handleLength: { ...LENGTH, maximum: 0.2, source: RACKET_FIP_SOURCE },
              gripDiameter: LENGTH,
              thickness: { ...LENGTH, maximum: 0.038, source: RACKET_FIP_SOURCE },
            },
          },
        },
      },
    },
    constraints: [
      {
        terms: { length: 1, handleLength: -1, headLength: -1 },
        minimum: 0,
        reason: "The handle and head must fit end to end.",
      },
      ...(params.kind === "tennis" ? [
        {
          terms: { gripDiameter: 1, neckRadius: -2 },
          minimum: 0,
          reason: "The neck must fit within the grip.",
        },
        {
          terms: { headWidth: 1, rimWidth: -2 },
          minimum: 16 * TENNIS_RACKET_HEAD_STRING_GAUGE,
          reason: "The opening must accommodate all sixteen main strings.",
        },
      ] : []),
    ],
  });
}

/** One axis of an elliptic head of the drawn area, as slender as the rule's. */
const tennisHead = (axis: "across" | "along") => ({
  type: "section-side",
  section: "ellipse",
  area: "headArea",
  across: "ruleWidth",
  along: "ruleLength",
  axis,
}) as const;

const LENGTH = {
  minimum: 0, maximum: null, open: "minimum", unit: "m", required: true,
  source: "Measure the selected racket in metres.",
} as const;

const MASS = {
  minimum: 0, maximum: null, open: "minimum", unit: "kg", required: true,
  source: "Weigh the finished racket including rubbers or strings.",
} as const;
