import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { TREE_JENKINS } from "./TREE_JENKINS";

/**
 * Dry mass of a tree above the ground and of its trunk, by the diameter of the trunk at
 * breast height `d` in centimetres.
 *
 * The whole is `exp(a + b ln d)` kilograms. The trunk is its wood and its bark, each a
 * share `exp(c + e / d)` of the whole.
 *
 * @reference [Jenkins et al. (2003), Forest Science 49(1)](https://research.fs.usda.gov/download/treesearch/6996.pdf):
 *   Tables 4 and 6 and pp. 18-20 on the hardwood pseudodata.
 */
export function treeBiomass(
  kind: AutoMovieArchetypeTree.Kind,
): Record<"dryMass" | "dryStem", IAutoMovieModelLaw<Dimension>> {
  const { source, maximum } = GROUPS[kind];
  const { b0, b1, stemWood, stemBark } = TREE_JENKINS[kind];
  const trunk = { dimension: "dbh", unit: "m", minimum: 0.025, maximum } as const;
  return {
    dryMass: {
      source: `${source}, whole tree`,
      inputs: [trunk],
      value: {
        function: "exp",
        of: {
          operator: "+",
          left: b0,
          right: {
            operator: "*",
            left: b1,
            right: { function: "ln", of: CENTIMETRES },
          },
        },
      },
      unit: "kg",
    },
    dryStem: {
      source: `${source}, trunk`,
      inputs: [trunk, { dimension: "dryMass", unit: "kg" }],
      value: {
        operator: "*",
        left: { dimension: "dryMass" },
        right: { operator: "+", left: share(stemWood), right: share(stemBark) },
      },
      unit: "kg",
    },
  };
}

type Dimension = AutoMovieArchetypeTree.Dimension;

const CENTIMETRES: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
  operator: "*",
  left: 100,
  right: { dimension: "dbh" },
};

const GROUPS: Readonly<Record<AutoMovieArchetypeTree.Kind, {
  readonly source: string;
  /** Thickest trunk that was measured, metres. */
  readonly maximum: number;
}>> = {
  whiteOak: {
    source: "Jenkins2003 hard maple, oak, hickory and beech",
    maximum: 2.3,
  },
  douglasFir: {
    source: "Jenkins2003 Douglas fir",
    maximum: 2.1,
  },
};

/** The share of the whole that one component has. */
function share(
  [c, e]: AutoMovieArchetypeTree.IEquation["stemWood"],
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return {
    function: "exp",
    of: {
      operator: "+",
      left: c,
      right: { operator: "/", left: e, right: CENTIMETRES },
    },
  };
}
