import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { countLimit } from "../authored-measures/countLimit";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { TREE_BANDS } from "./TREE_BANDS";
import { TREE_BIOMASS } from "./TREE_BIOMASS";
import { TREE_UNITS } from "./TREE_UNITS";
import { declareTree } from "./declareTree";

/** Declare dry biomass by species and bind each limb measurement to its authored value. */
export function createTreeArchetype(
  params: AutoMovieArchetypeTree.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTree.Affordance, Dimension> {
  const { kind, height, dbh, moisture, crownBase, branches, source, species } =
    params;
  const limb = "branchHeight" in params ? params : undefined;
  const count = {
    name: "branches",
    value: branches ?? 0,
    least: 0,
    most: MOST_COPIES,
    reason: "Lower branches are counted.",
  };
  const option = (
    name: AutoMovieArchetypeTree.Kind,
  ): IAutoMovieModelOption<Dimension> => ({
    // A published kind declares its Jenkins (2003) dry-mass laws on its option;
    // another species states both dry masses directly.
    ...(species === undefined ? { laws: TREE_BIOMASS[name] } : {}),
    choices: {
      source: specimenChoice<Dimension>(source, TREE_BANDS[name], TREE_UNITS, {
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
      }),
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
        : {
            branches: countLimit<Dimension>(
              count.least,
              count.reason,
              limb === undefined ? 0 : count.most,
            ),
          }),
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
    },
    clauses: limb === undefined ? [] : [
      {
        enabled: { operator: ">", left: count.value, right: 0 },
        fixed: {
          branchHeight: limb.branchHeight,
          branchGap: limb.branchGap,
          branchDiameter: limb.branchDiameter,
          branchLength: limb.branchLength,
        },
        limits: {
          ...authoredLimits<Dimension>(TREE_UNITS, {
            branchHeight: "The first branch starts above ground.",
            branchDiameter: "A lower branch has a round cross section.",
            branchLength: "The branch projects beyond the trunk.",
          }),
          branchGap: ruleLimit<Dimension>("m", 0, null, "The branches rise from the lowest branch."),
        },
        constraints: branchConstraints(limb.seatOut).map((row) => ({
          ...row,
          requires: [count],
        })),
      },
    ],
    constraints: [
      {
        terms: { dryMass: 1, dryStem: -1 },
        minimum: 0,
        reason: "The trunk is part of the tree's mass.",
      },
    ],
  };
  return declareTree(params, draw, count);
}

type Dimension = AutoMovieArchetypeTree.Dimension;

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
