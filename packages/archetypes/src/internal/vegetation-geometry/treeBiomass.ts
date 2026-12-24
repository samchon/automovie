import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";

/**
 * Dry mass of a tree above the ground and of its trunk, by the diameter of the trunk at
 * breast height `d` in centimetres.
 *
 * The whole is `exp(a + b ln d)` kilograms. The trunk is its wood and its bark, each a
 * share `exp(c + e / d)` of the whole.
 *
 * @reference Jenkins et al. (2003), Forest Science 49(1), Tables 4 and 6, and pp. 18-20
 *   on the hardwood pseudodata. https://research.fs.usda.gov/download/treesearch/6996.pdf
 */
export function treeBiomass(
  kind: AutoMovieArchetypeTree.Kind,
): Record<"dryMass" | "dryStem", IAutoMovieModelLaw<Dimension>> {
  const { source, whole, wood, bark, maximum } = SPECIES[kind];
  const trunk = { dimension: "dbh", unit: "m", minimum: 0.025, maximum } as const;
  return {
    dryMass: {
      source: `${source}, whole tree`,
      inputs: [trunk],
      value: {
        function: "exp",
        of: {
          operator: "+",
          left: whole[0],
          right: {
            operator: "*",
            left: whole[1],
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
        right: { operator: "+", left: share(wood), right: share(bark) },
      },
      unit: "kg",
    },
  };
}

type Dimension = AutoMovieArchetypeTree.Dimension;
type Pair = readonly [number, number];

const CENTIMETRES: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
  operator: "*",
  left: 100,
  right: { dimension: "dbh" },
};

const SPECIES: Readonly<Record<AutoMovieArchetypeTree.Kind, {
  readonly source: string;
  readonly whole: Pair;
  readonly wood: Pair;
  readonly bark: Pair;
  /** Thickest trunk that was measured, metres. */
  readonly maximum: number;
}>> = {
  whiteOak: {
    source: "Jenkins2003 hard maple, oak, hickory and beech",
    whole: [-2.0127, 2.4342],
    wood: [-0.3065, -5.424],
    bark: [-2.0129, -1.6805],
    maximum: 2.3,
  },
  douglasFir: {
    source: "Jenkins2003 Douglas fir",
    whole: [-2.2304, 2.4435],
    wood: [-0.3737, -1.8055],
    bark: [-2.098, -1.1432],
    maximum: 2.1,
  },
};

/** The share of the whole that one component has. */
function share([c, e]: Pair): IAutoMovieModelDeclaration.IFunction<Dimension> {
  return {
    function: "exp",
    of: {
      operator: "+",
      left: c,
      right: { operator: "/", left: e, right: CENTIMETRES },
    },
  };
}
