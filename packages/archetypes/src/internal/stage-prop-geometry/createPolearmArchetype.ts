import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { modelChoice } from "../authored-measures/modelChoice";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { POLEARM_BANDS } from "./POLEARM_BANDS";
import { POLEARM_FORMS } from "./POLEARM_FORMS";
import { POLEARM_LANCE_LENGTH } from "./POLEARM_LANCE_LENGTH";
import { POLEARM_LAWS } from "./POLEARM_LAWS";
import { POLEARM_MODELS } from "./POLEARM_MODELS";
import { POLEARM_REFERENCE } from "./POLEARM_REFERENCE";
import { POLEARM_UNITS } from "./POLEARM_UNITS";
import { declarePolearm } from "./declarePolearm";
import { difference } from "../authored-measures/difference";

type Dimension = AutoMovieArchetypePolearm.Dimension;
type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

/**
 * Where one hand holds the shaft unless its author says so, and all of the shaft
 * that is free about that place.
 */
const GRIP_LAW = {
  gripHeight: scaled(0.5, quantity<Dimension>("length")),
  gripLength: scaled(2, {
    operator: "min",
    left: quantity<Dimension>("gripHeight"),
    right: difference(
      quantity<Dimension>("length"),
      quantity<Dimension>("gripHeight"),
    ),
  }),
} as const;

const HEAD_MASS: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: "mass",
  open: "both",
  required: true,
  unit: "kg",
  source: "The head is lighter than the whole.",
};

/** What the parts of a head need of one another. */
const HEADED: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { bladeWidest: 1, socketLength: -1 },
    minimum: 0,
    reason: "The blade is widest above its socket.",
  },
  {
    terms: { headLength: 1, bladeWidest: -1 },
    minimum: 0,
    reason: "The blade is widest below its point.",
  },
  {
    terms: { headWidth: 1, neckWidth: -1 },
    minimum: 0,
    reason: "The blade widens from its socket.",
  },
  {
    terms: { headWidth: 1, pointWidth: -1 },
    minimum: 0,
    reason: "The blade narrows to its point.",
  },
  {
    terms: { neckWidth: 1, headThickness: -1 },
    minimum: 0,
    reason: "The socket is as wide as the blade's root is thick.",
  },
];

/** One hand's place on the shaft. */
const GRIPPED: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { gripHeight: 1, gripLength: -0.5 },
    minimum: 0,
    reason: "The whole hand is on the shaft.",
  },
  {
    terms: { length: 1, gripHeight: -1, gripLength: -0.5 },
    minimum: 0,
    reason: "The whole hand is on the shaft.",
  },
];

/** Declare a polearm from the parts it has, catalogued or its author's own. */
export function createPolearmArchetype(
  params: AutoMovieArchetypePolearm.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePolearm.Affordance, Dimension> {
  const { kind } = params;
  const { colors: _colors, ...fixed } = params;
  const form: AutoMovieArchetypePolearm.IForm = {
    ...POLEARM_FORMS[kind],
    ...params.form,
  };
  const { headed, gripped } = form;
  const laws = {
    ...(headed ? POLEARM_LAWS : {}),
    ...(gripped ? GRIP_LAW : {}),
  };
  const reference: Partial<Record<Dimension, number>> = headed
    ? POLEARM_REFERENCE
    : {};
  const head: Limits = headed
    ? {
        ...authoredLimits<Dimension>(POLEARM_UNITS, {
          headLength: "The head has a length.",
          headWidth: "The head has a width.",
        }),
        headMass: HEAD_MASS,
      }
    : {};
  const shaft: Limits = authoredLimits<Dimension>(POLEARM_UNITS, {
    length: "The shaft has a length.",
    diameter: "The shaft has a diameter.",
  });
  const mass = authoredLimit<Dimension>("kg", "The polearm has a mass.");
  const { headLength: _length, ...lanceHead } = head;
  return declarePolearm(
    withReference<Dimension>(
      {
        family: "polearm",
        units: POLEARM_UNITS,
        seed,
        fixed,
        laws,
        limits: {
          ...authoredLimits<Dimension>(
            POLEARM_UNITS,
            Object.fromEntries(
              Object.keys(laws).map((key) => [key, `The polearm has a ${key}.`]),
            ),
          ),
          ...(headed
            ? {
                socketShare: {
                  required: true,
                  minimum: 0,
                  maximum: 1,
                  open: "both",
                  unit: "",
                  source: "Socket and blade share the head's mass.",
                },
              }
            : {}),
        },
        constraints: [...(headed ? HEADED : []), ...(gripped ? GRIPPED : [])],
        choices: {
          parts: foreignSizes<Dimension>(POLEARM_UNITS, [
            "length",
            "diameter",
            "mass",
            ...(Object.keys({ ...head, ...laws, ...reference }) as Dimension[]),
          ]),
          kind: {
            value: kind,
            options: {
              staff: { limits: { ...shaft, ...head, mass } },
              spear: {
                limits: shaft,
                choices: {
                  model: modelChoice<Dimension>(
                    kind === "spear" ? params.model : undefined,
                    POLEARM_MODELS.spear!,
                    POLEARM_UNITS,
                    { ...head, mass },
                    {
                      met1989: { bands: POLEARM_BANDS.spear },
                      walesIron: { bands: POLEARM_BANDS.spear },
                    },
                  ),
                },
              },
              lance: {
                limits: { ...lanceHead, diameter: shaft.diameter },
                choices: {
                  model: {
                    value:
                      (kind === "lance" ? params.model : undefined) ??
                      "pattern1894",
                    options: {
                      pattern1894: {
                        bands: POLEARM_BANDS.lance,
                        limits: {
                          headLength: {
                            minimum: 0,
                            maximum: POLEARM_LANCE_LENGTH,
                            open: "both",
                            required: true,
                            unit: "m",
                            source: "The head is a part of the whole.",
                          },
                        },
                        laws: {
                          length: {
                            operator: "-",
                            left: POLEARM_LANCE_LENGTH,
                            right: { dimension: "headLength" },
                          },
                        },
                      },
                      specimen: {
                        limits: {
                          length: shaft.length,
                          ...(headed ? { headLength: head.headLength } : {}),
                          mass,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      reference,
    ),
    params,
    form,
  );
}
