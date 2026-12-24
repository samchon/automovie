import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { modelChoice } from "../authored-measures/modelChoice";
import { withReference } from "../authored-measures/withReference";
import { SHIELD_BINDING } from "./SHIELD_BINDING";
import { SHIELD_FORMS } from "./SHIELD_FORMS";
import { SHIELD_LAWS } from "./SHIELD_LAWS";
import { SHIELD_MODELS } from "./SHIELD_MODELS";
import { SHIELD_REFERENCE } from "./SHIELD_REFERENCE";
import { SHIELD_UNITS } from "./SHIELD_UNITS";
import { declareShield } from "./declareShield";

type Dimension = AutoMovieArchetypeShield.Dimension;

/** What a hand through the board needs of its sizes. */
const CENTRE: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { bossRadius: 1, bossWall: -1, holeRadius: -1 },
    minimum: 0,
    reason: "The boss's edge sits on the board round the hand's hole.",
  },
  {
    terms: { gripLength: 1, holeRadius: -2 },
    minimum: 0,
    reason: "The grip spans the hand's hole.",
  },
];

/** What only a shield with straps has a reference for. */
const STRAPPED: ReadonlySet<string> = new Set(
  Object.keys(SHIELD_REFERENCE.strapped).filter(
    (key) => !(key in SHIELD_REFERENCE.round),
  ),
);

/** Declare a shield from the parts it has: a read buckler, or its author's sizes. */
export function createShieldArchetype(
  params: AutoMovieArchetypeShield.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeShield.Affordance, Dimension> {
  const { kind } = params;
  const { colors: _colors, ...fixed } = params;
  const form: AutoMovieArchetypeShield.IForm = {
    ...SHIELD_FORMS[kind],
    ...(params.edge === undefined ? {} : { edge: params.edge }),
    ...params.form,
  };
  const laws = SHIELD_LAWS[form.hold];
  const reference: Partial<Record<Dimension, number>> = {
    ...(form.hold === "strapped" ? SHIELD_REFERENCE.strapped : {}),
    ...SHIELD_REFERENCE[kind],
    ...(form.edge === "bound" ? SHIELD_BINDING : {}),
  };
  const own = [
    ...(["diameter", "mass"] as const),
    ...(Object.keys(laws) as Dimension[]),
    ...(Object.keys(reference) as Dimension[]).filter(
      (key) => form.hold === "strapped" || !STRAPPED.has(key),
    ),
  ];
  const sized = authoredLimits<Dimension>(SHIELD_UNITS, {
    diameter: "The shield has a diameter.",
    mass: "The shield has a mass.",
  });
  return declareShield(
    withReference<Dimension>(
      {
        family: "shield",
        units: SHIELD_UNITS,
        seed,
        fixed,
        laws,
        limits: authoredLimits<Dimension>(
          SHIELD_UNITS,
          Object.fromEntries(
            Object.keys(laws).map((key) => [key, `The shield has a ${key}.`]),
          ),
        ),
        constraints: form.hold === "centre" ? CENTRE : [],
        choices: {
          kind: {
            value: kind,
            options: {
              buckler: {
                choices: {
                  model: modelChoice<Dimension>(
                    params.model,
                    SHIELD_MODELS.buckler!,
                    SHIELD_UNITS,
                    sized,
                  ),
                },
              },
              round: { limits: sized },
              strapped: { limits: sized },
            },
          },
          parts: foreignSizes<Dimension>(SHIELD_UNITS, own),
        },
      },
      Object.fromEntries(
        Object.entries(reference).filter(
          ([key]) => own.includes(key as Dimension) && !(key in laws),
        ),
      ),
    ),
    params,
    form,
  );
}
