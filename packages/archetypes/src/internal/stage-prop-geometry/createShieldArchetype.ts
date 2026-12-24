import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { openLaws } from "../authored-measures/openLaws";
import { statedLimits } from "../authored-measures/statedLimits";
import { withReference } from "../authored-measures/withReference";
import { SHIELD_BINDING } from "./SHIELD_BINDING";
import { SHIELD_LAWS } from "./SHIELD_LAWS";
import { SHIELD_MODELS } from "./SHIELD_MODELS";
import { SHIELD_REFERENCE } from "./SHIELD_REFERENCE";
import { SHIELD_UNITS } from "./SHIELD_UNITS";
import { declareShield } from "./declareShield";

type Dimension = AutoMovieArchetypeShield.Dimension;
type Kind = AutoMovieArchetypeShield.Kind;
type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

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

/** Declare a catalogued buckler, a round shield, a strapped one or a specimen. */
export function createShieldArchetype(
  params: AutoMovieArchetypeShield.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeShield.Affordance, Dimension> {
  const { kind } = params;
  const edge = params.edge ?? (kind === "round" ? "bound" : "plain");
  const bucklers = SHIELD_MODELS.buckler!;
  const laws = SHIELD_LAWS[kind];
  const named = (keys: readonly string[], reason: string): Limits =>
    authoredLimits<Dimension>(
      SHIELD_UNITS,
      Object.fromEntries(keys.map((key) => [key, reason])),
    );
  /** What only the other holds have, named by a kind the author did not choose. */
  const own = new Set([
    ...Object.keys(laws),
    ...Object.keys(SHIELD_REFERENCE[kind]),
  ]);
  const foreign = (name: Kind): Limits =>
    name === kind
      ? {}
      : named(
          [
            ...Object.keys(SHIELD_LAWS[name]),
            ...Object.keys(SHIELD_REFERENCE[name]),
          ].filter((key) => !own.has(key)),
          `A ${name} shield has it.`,
        );
  const sized = (name: Kind): Limits => ({
    ...foreign(name),
    ...authoredLimits<Dimension>(SHIELD_UNITS, {
      diameter: `Author-supplied ${name} shield diameter`,
      mass: `Author-supplied ${name} shield mass`,
    }),
  });
  return declareShield(
    withReference<Dimension>(
      {
        family: "shield",
        units: SHIELD_UNITS,
        seed,
        fixed: params,
        laws: openLaws<Dimension>(params, laws),
        limits: statedLimits<Dimension>(
          params,
          SHIELD_UNITS,
          Object.fromEntries(
            Object.keys(laws).map((key) => [key, `The shield has a ${key}.`]),
          ),
        ),
        constraints: kind === "strapped" ? [] : CENTRE,
        choices: {
          edge: {
            value: edge,
            options: {
              bound: {
                limits:
                  edge === "bound"
                    ? {}
                    : named(["binding"], "A bound edge has a binding."),
              },
              plain: {},
            },
          },
          kind: {
            value: kind,
            options: {
              buckler: {
                limits: foreign("buckler"),
                choices: {
                  model: {
                    value: params.model,
                    // A buckler drawn from the seed is one of the read ones.
                    options:
                      params.model === "specimen"
                        ? {
                            specimen: {
                              limits: authoredLimits<Dimension>(SHIELD_UNITS, {
                                diameter: "The author's buckler has a diameter.",
                                mass: "The author's buckler has a mass.",
                              }),
                            },
                          }
                        : {
                            a315: { figures: bucklers.a315 },
                            a316: { figures: bucklers.a316 },
                          },
                  },
                },
              },
              round: { limits: sized("round") },
              strapped: { limits: sized("strapped") },
            },
          },
        },
      },
      {
        ...SHIELD_REFERENCE[kind],
        ...(edge === "bound" ? SHIELD_BINDING : {}),
      },
    ),
    params,
    edge,
  );
}
