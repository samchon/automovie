import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { STAGE_AXE } from "./STAGE_AXE";
import { STAGE_SHAFT_LAWS } from "./STAGE_SHAFT_LAWS";
import { STAGE_SHAFT_PART_LAWS } from "./STAGE_SHAFT_PART_LAWS";
import { STAGE_SHAFT_UNITS } from "./STAGE_SHAFT_UNITS";
import { STAGE_WEAPON_FORMS } from "./STAGE_WEAPON_FORMS";
import { declareStageWeaponProp } from "./declareStageWeaponProp";

type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;
type Constraint = IAutoMovieModelConstraint<Dimension>;

const keysOf = (row: object): Dimension[] => Object.keys(row) as Dimension[];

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

/** The axe's root lies within the head's height. */
const rooted = (root: number): readonly Constraint[] => [
  {
    terms: { height: 1, axeHeight: -1, axeLength: -0.5 * root },
    minimum: 0,
    reason: "The axe grows from the upright head.",
  },
  {
    terms: { axeHeight: 1, axeLength: -0.5 * root, height: -1, headLength: 1 },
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
  const { colors: _colors, axe: outline, ...fixed } = params;
  const axe = { ...STAGE_AXE, ...outline };
  const form: AutoMovieArchetypeStageWeaponProp.IForm = {
    ...STAGE_WEAPON_FORMS[kind],
    ...params.form,
  };
  const laws = {
    ...(form.axe && form.head === "upright" ? STAGE_SHAFT_PART_LAWS.axe : {}),
    ...(form.sideBlade && form.head === "blade"
      ? STAGE_SHAFT_PART_LAWS.sideBlade
      : {}),
    ...STAGE_SHAFT_LAWS[kind],
  };
  return declareStageWeaponProp(
    {
      family: "stageWeaponProp",
      units: STAGE_SHAFT_UNITS,
      seed,
      fixed,
      laws,
      limits: authoredLimits<Dimension>(STAGE_SHAFT_UNITS, {
        height: "Authored height of the standing prop.",
        mass: "Weigh the complete padded prop.",
        ...Object.fromEntries(
          keysOf(laws).map((key) => [key, `The prop has a ${key}.`]),
        ),
      }),
      constraints: constraintsOf(form, axe.root),
      choices: {
        kind: {
          value: kind,
          options: Object.fromEntries(
            Object.keys(STAGE_SHAFT_LAWS).map((name) => [name, {}]),
          ),
        },
        parts: foreignSizes<Dimension>(STAGE_SHAFT_UNITS, [
          "height",
          "mass",
          ...keysOf(laws),
        ]),
      },
    },
    params,
    form,
    axe,
  );
}

const constraintsOf = (
  { head, axe }: AutoMovieArchetypeStageWeaponProp.IForm,
  root: number,
): readonly Constraint[] => {
  const held = holdOf("gripHeight");
  switch (head) {
    case "ball":
      return held;
    case "upright":
      return [...held, ROUND, ...(axe ? rooted(root) : [])];
    case "block":
      return [...held, BLOCK];
    case "links":
      return [...held, ...LINKED];
    case "blade":
      return [...held, ...holdOf("gripLower"), ...holdOf("gripUpper")];
  }
};
