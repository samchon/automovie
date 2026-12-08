import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { applyXpbdArticulationVelocityChange } from "./applyXpbdArticulationVelocityChange";
import { commitXpbdArticulationSupport } from "./commitXpbdArticulationSupport";
import { prepareSolveXpbdArticulationContacts } from "./prepareSolveXpbdArticulationContacts";
import { prepareXpbdArticulationFactor } from "./prepareXpbdArticulationFactor";
import { prepareXpbdArticulationMotorsClamp } from "./prepareXpbdArticulationMotorsClamp";
import { prepareXpbdArticulationMotorsLock } from "./prepareXpbdArticulationMotorsLock";
import { prepareXpbdArticulationPropagation } from "./prepareXpbdArticulationPropagation";

/**
 * Solve one tree's motors, from its root.
 */
export function prepareSolveTree(
  h: number,
): (
  top: AutoMovieEngineXpbdArticulation.INode,
  patches: AutoMovieEngineXpbdWorld.IPatches,
  task: AutoMovieEngineXpbdWorld.IRootTask | undefined,
  warm: AutoMovieEngineXpbdSupportRows.IWarm | undefined,
) => void {
  const factor: ReturnType<
    typeof prepareXpbdArticulationFactor
  > = prepareXpbdArticulationFactor(h);
  const solve: ReturnType<typeof prepareSolveXpbdArticulationContacts> =
    prepareSolveXpbdArticulationContacts(h);
  const clamp: ReturnType<typeof prepareXpbdArticulationMotorsClamp> = prepareXpbdArticulationMotorsClamp(
    h,
  );
  const lock: ReturnType<typeof prepareXpbdArticulationMotorsLock> = prepareXpbdArticulationMotorsLock(
    h,
  );
  return (top, patches, task, warm) => {
    const tree: AutoMovieEngineXpbdArticulation.ITree = top.readTree!();
    if (
      !tree.edges.some((edge: AutoMovieEngineXpbdArticulation.IEdge): boolean =>
        edge.axes.some(
          (axis: AutoMovieEngineXpbdArticulation.IAxis): boolean =>
            axis.motor !== undefined,
        ),
      )
    )
      return;
    let held: AutoMovieEngineXpbdArticulation.IHeld;
    let factored: AutoMovieEngineXpbdArticulation.IFactor | null;
    do {
      factored = factor(tree);
      if (factored === null) return;
      held = solve(
        tree,
        factored,
        prepareXpbdArticulationPropagation(tree, factored, true)(),
        patches,
        task,
        warm,
      );
    } while (
      clamp(tree, factored, held.response) ||
      lock(tree, held.response)
    );
    commitXpbdArticulationSupport(held);
    applyXpbdArticulationVelocityChange(tree, held.response);
  };
}
