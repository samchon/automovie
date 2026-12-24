import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignLimits } from "../authored-measures/foreignLimits";
import { openLaws } from "../authored-measures/openLaws";
import { statedLimits } from "../authored-measures/statedLimits";
import { STAGE_SHAFT_LAWS } from "./STAGE_SHAFT_LAWS";
import { STAGE_SHAFT_UNITS } from "./STAGE_SHAFT_UNITS";
import { declareStageWeaponProp } from "./declareStageWeaponProp";

type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;
type Kind = AutoMovieArchetypeStageWeaponProp.Kind;
type Constraint = IAutoMovieModelConstraint<Dimension>;

const sizesOf = (kind: Kind): Dimension[] =>
  Object.keys(STAGE_SHAFT_LAWS[kind]) as Dimension[];

/** One hand's hold lies wholly on the shaft. */
const holdOf = (middle: Dimension): Constraint[] => [
  {
    terms: { [middle]: 1, gripLength: -0.5 },
    minimum: 0,
    reason: "The whole hand is on the shaft.",
  },
  {
    terms: { shaftLength: 1, [middle]: -1, gripLength: -0.5 },
    minimum: 0,
    reason: "The whole hand is on the shaft.",
  },
];

/** A head with two round ends. */
const ROUND: Constraint = {
  terms: { headLength: 1, headWidth: -1 },
  minimum: 0,
  reason: "The head's round ends lie within its length.",
};

const AXE: readonly Constraint[] = [
  {
    terms: { height: 1, axeHeight: -1, axeLength: -0.2 },
    minimum: 0,
    reason: "The axe grows from the upright head.",
  },
  {
    terms: { axeHeight: 1, axeLength: -0.2, height: -1, headLength: 1 },
    minimum: 0,
    reason: "The axe grows from the upright head.",
  },
];

const LINKED: readonly Constraint[] = [
  {
    terms: { height: 1, headWidth: -1, shaftLength: -1 },
    minimum: 0,
    reason: "Two links join the shaft and the ball.",
  },
];

/** A block beside its shaft still stands on the shaft's end. */
const BLOCK: Constraint = {
  terms: { headWidth: 0.5, headOffset: -1, shaftDiameter: -0.5 },
  minimum: 0,
  reason: "The block covers the shaft's end.",
};

/** Declare a padded long prop of its kind's outline, or of its author's sizes. */
export function createStageWeaponPropArchetype(
  params: AutoMovieArchetypeStageWeaponProp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageWeaponProp.Affordance,
  Dimension
> {
  const { kind } = params;
  const own = sizesOf(kind);
  // Height and head leave the shaft its length; only links leave it free.
  const stated =
    kind === "linked" ? params : { ...params, shaftLength: undefined };
  return declareStageWeaponProp(
    {
      family: "stageWeaponProp",
      units: STAGE_SHAFT_UNITS,
      seed,
      fixed: params,
      laws: openLaws<Dimension>(stated, STAGE_SHAFT_LAWS[kind]),
      limits: {
        ...authoredLimits<Dimension>(STAGE_SHAFT_UNITS, {
          height: "Authored height of the standing prop.",
          mass: "Weigh the complete padded prop.",
        }),
        ...statedLimits<Dimension>(
          stated,
          STAGE_SHAFT_UNITS,
          Object.fromEntries(own.map((key) => [key, `The prop has a ${key}.`])),
        ),
      },
      constraints: [...constraintsOf(kind)],
      choices: {
        kind: {
          value: kind,
          options: Object.fromEntries(
            (Object.keys(STAGE_SHAFT_LAWS) as Kind[]).map((name) => [
              name,
              name === kind
                ? {}
                : {
                    limits: foreignLimits<Dimension>(
                      STAGE_SHAFT_UNITS,
                      own,
                      sizesOf(name),
                      `A ${name} has it.`,
                    ),
                  },
            ]),
          ),
        },
      },
    },
    params,
  );
}

const constraintsOf = (kind: Kind): readonly Constraint[] => {
  switch (kind) {
    case "mace":
      return holdOf("gripHeight");
    case "pike":
    case "shuo":
      return [...holdOf("gripHeight"), ROUND];
    case "halberd":
      return [...holdOf("gripHeight"), ROUND, ...AXE];
    case "offsetHammer":
      return [...holdOf("gripHeight"), BLOCK];
    case "linked":
      return [...holdOf("gripHeight"), ...LINKED];
    case "longBlade":
    case "crescentBlade":
    case "sideBlade":
    case "serpentBlade":
      return [
        ...holdOf("gripHeight"),
        ...holdOf("gripLower"),
        ...holdOf("gripUpper"),
      ];
  }
};
