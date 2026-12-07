import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { IRespondXpbdArticulationMove } from "./IRespondXpbdArticulationMove";
import type { IRespondXpbdArticulationPrepared } from "./IRespondXpbdArticulationPrepared";
import type { IRespondXpbdArticulationTouched } from "./IRespondXpbdArticulationTouched";
import type { RespondXpbdArticulationFactor } from "./RespondXpbdArticulationFactor";
import { prepareXpbdArticulationPropagation } from "./prepareXpbdArticulationPropagation";

/**
 * Hold every free axis a move by a multiplier would carry onto or past one of
 * its bounds and factor its tree again; a tree that turns singular answers none
 * for the rest of the pass. True when any axis was newly held.
 */
export function prepareRespondXpbdArticulationLimit(
  factor: RespondXpbdArticulationFactor,
  touched: readonly IRespondXpbdArticulationTouched[],
  moves: readonly (IRespondXpbdArticulationMove | undefined)[],
): (scale: number) => boolean {
  return (scale) => {
    let held: boolean = false;
    for (const [at, move] of moves.entries()) {
      if (move === undefined) continue;
      const tree: IRespondXpbdArticulationPrepared = touched[at]!.prepared!;
      let newly: boolean = false;
      tree.tree.edges.forEach(
        (edge: AutoMovieEngineXpbdArticulation.IEdge, e: number): void =>
          edge.axes.forEach(
            (axis: AutoMovieEngineXpbdArticulation.IAxis, k: number): void => {
              const q: number | null = tree.coordinates[e]![k]!;
              if (
                axis.locked !== true &&
                q !== null &&
                edge.joint.axes[k]!.reaches(q + move.rates[e]![k]! * scale)
              ) {
                axis.locked = true;
                newly = true;
              }
            },
          ),
      );
      if (!newly) continue;
      const factored: AutoMovieEngineXpbdArticulation.IFactor | null =
        factor(tree.tree);
      if (factored === null) touched[at]!.prepared = null;
      else
        tree.propagate = prepareXpbdArticulationPropagation(
          tree.tree,
          factored,
          false,
        );
      held = true;
    }
    return held;
  };
}
