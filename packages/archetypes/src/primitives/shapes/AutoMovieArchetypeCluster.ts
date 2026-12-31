import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShape,
  IAutoMovieModelShapePattern,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareClusterBranching } from "../../internal/primitives/cluster/declareClusterBranching";
import { declareClusterGrid } from "../../internal/primitives/cluster/declareClusterGrid";
import { declareClusterLoose } from "../../internal/primitives/cluster/declareClusterLoose";
import type { IAutoMovieArchetypeSolid } from "./IAutoMovieArchetypeSolid";

/** Procedural solid patterns made from one repeated element. */
export namespace AutoMovieArchetypeCluster {
  type Bound<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;

  /** Inputs shared by all pattern cluster forms. */
  export interface IBase extends IAutoMovieArchetypeSolid {
    /** Shape copied by the pattern, in its own frame. */
    readonly element: Bound<IAutoMovieModelShape>;
  }

  /** A pattern grown as branching limbs that copy the element. */
  export interface IBranchingInput extends IBase {
    readonly rule: Bound<Omit<IAutoMovieModelShapePattern.IGrowth, "type">>;
  }

  /** A pattern laid out on a lattice of rows and columns. */
  export interface IGridInput extends IBase {
    readonly rule: Bound<Omit<IAutoMovieModelShapePattern.ILattice, "type">>;
  }

  /** A pattern of copies scattered over a place in the leaf's local frame by a seed. */
  export interface ILooseInput extends IBase {
    readonly rule: Bound<Omit<IAutoMovieModelShapePattern.IScatter, "type">>;
  }

  /** Declare a pattern whose copies grow from branching limbs. */
  export function branching(input: IBranchingInput): IAutoMoviePartLeaf {
    return declareClusterBranching(input);
  }

  /** Declare a pattern of copies in a lattice. */
  export function grid(input: IGridInput): IAutoMoviePartLeaf {
    return declareClusterGrid(input);
  }

  /** Declare a pattern of copies scattered by a seed in the leaf's local frame. */
  export function loose(input: ILooseInput): IAutoMoviePartLeaf {
    return declareClusterLoose(input);
  }
}
