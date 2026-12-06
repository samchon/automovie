import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";
import { TREE_BRANCHES } from "./TREE_BRANCHES";

/**
 * Each branch dimension's band, provisional: no forestry source states a
 * climbable tree's lower limbs, so the bands stage one, the lowest branch
 * from a standing reach to beyond a jump's.
 */
export const TREE_BRANCH_BANDS: Readonly<
  Record<AutoMovieArchetypeTree.BranchDimension, IAutoMovieArchetypeBand>
> = {
  branchHeight: AutoMovieArchetypeBand.of("m", 1.4, 3.2, TREE_BRANCHES, true),
  branchGap: AutoMovieArchetypeBand.of("m", 0.6, 0.9, TREE_BRANCHES, true),
  branchDiameter: AutoMovieArchetypeBand.of("m", 0.1, 0.18, TREE_BRANCHES, true),
  branchLength: AutoMovieArchetypeBand.of("m", 1.5, 2.5, TREE_BRANCHES, true),
};
