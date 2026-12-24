import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { countLimit } from "../authored-measures/countLimit";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { TREE_BANDS } from "./TREE_BANDS";
import { TREE_UNITS } from "./TREE_UNITS";
import { declareTree } from "./declareTree";

type Dimension = AutoMovieArchetypeTree.Dimension;

/** Declare dry biomass by species and bind each limb measurement to its authored value. */
export function createTreeArchetype(
  params: AutoMovieArchetypeTree.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTree.Affordance, Dimension> {
  const { kind, height, dbh, moisture, crownBase, branches, source, species } =
    params;
  const inputs = [{ variable: "dbh", dimension: "dbh" }] as const;
  const option = (
    name: AutoMovieArchetypeTree.Kind,
  ): IAutoMovieModelOption<Dimension> => ({
    choices: {
      source: specimenChoice<Dimension>(
        source,
        TREE_BANDS[name],
        TREE_UNITS,
        {
          crownBase: ruleLimit<Dimension>(
            "",
            0,
            1,
            "The crown begins between the ground and the tree's top.",
          ),
          moisture: ruleLimit<Dimension>(
            "",
            0,
            null,
            "Green wood holds its dry mass and its water.",
          ),
        },
      ),
    },
  });
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "tree",
    units: TREE_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      height,
      dbh,
      moisture,
      crownBase,
      branches,
      dryMass: species?.dryMass,
      dryStem: species?.dryStem,
    },
    limits: {
      // A tree without lower branches has no count to state.
      ...(branches === undefined
        ? {}
        : { branches: countLimit<Dimension>(0, "Lower branches are counted.") }),
      ...(species === undefined
        ? {}
        : authoredLimits<Dimension>(TREE_UNITS, {
            dryMass: "The dry mass of the tree above the ground.",
            dryStem: "The dry mass of its trunk, wood and bark.",
          })),
    },
    choices: {
      kind: {
        value: kind,
        options: {
          whiteOak: option("whiteOak"),
          douglasFir: option("douglasFir"),
        },
      },
      limbs: {
        value: "branchHeight" in params ? "branched" : "bare",
        options: {
          bare: {},
          branched: "branchHeight" in params ? {
            figures: {
              branchHeight: params.branchHeight,
              branchGap: params.branchGap,
              branchDiameter: params.branchDiameter,
              branchLength: params.branchLength,
            },
          } : {},
        },
      },
    },
    /**
     * @todo A law of the compiler with its coefficients as data, such as `ln m = a
     *   + b ln d` and a share `exp(a + b / d)`, each with its unit and range. It
     *   replaces these two names, and any species then states its own equation
     *   in place of its two dry masses.
     */
    ...(species === undefined
      ? {
          laws: {
            dryMass: { source: `Jenkins2003.${kind}.aboveground`, inputs },
            dryStem: { source: `Jenkins2003.${kind}.stem`, inputs },
          },
        }
      : {}),
    constraints: [
      {
        terms: { dryMass: 1, dryStem: -1 },
        minimum: 0,
        reason: "The trunk is part of the tree's mass.",
      },
      ...("branchHeight" in params ? branchConstraints(params.seatOut) : []),
    ],
  };
  return declareTree(params, draw);
}

/** Where the lower branches and the seats on them may lie. */
function branchConstraints(
  seatOut: number,
): readonly IAutoMovieModelConstraint<Dimension>[] {
  return [
    {
      terms: { branchHeight: 1, branchDiameter: -0.5 },
      minimum: 0,
      reason: "The lowest branch clears the ground.",
    },
    {
      terms: { branchLength: 1 },
      minimum: seatOut,
      reason: "A person sits on the branch, not beyond its end.",
    },
  ];
}
