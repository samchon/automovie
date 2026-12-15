import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdSupportRows } from "../../physics/contact/AutoMovieCoreXpbdSupportRows";
import type { AutoMovieCoreXpbdWorld } from "../../physics/solver/AutoMovieCoreXpbdWorld";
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
  top: AutoMovieCoreXpbdArticulation.INode,
  patches: AutoMovieCoreXpbdWorld.IPatches,
  task: AutoMovieCoreXpbdWorld.IRootTask | undefined,
  warm: AutoMovieCoreXpbdSupportRows.IWarm | undefined,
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
    const tree: AutoMovieCoreXpbdArticulation.ITree = top.readTree!();
    if (
      !tree.edges.some((edge: AutoMovieCoreXpbdArticulation.IEdge): boolean =>
        edge.axes.some(
          (axis: AutoMovieCoreXpbdArticulation.IAxis): boolean =>
            axis.motor !== undefined,
        ),
      )
    )
      return;
    let held: AutoMovieCoreXpbdArticulation.IHeld;
    let factored: AutoMovieCoreXpbdArticulation.IFactor | null;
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
