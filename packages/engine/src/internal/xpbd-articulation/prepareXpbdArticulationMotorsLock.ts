import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";

/**
 * Lock every free axis whose rate after the solve carries its coordinate onto
 * or past one of its bounds over the substep (`reachesXpbdJointBound`), so an
 * axis moving outward at its limit is held at zero rate (prescribed motion,
 * Featherstone 2008, section 7.3; a joint limit enforced once the joint
 * reaches it moving outward, Kokkevis 2004, "Practical physics for
 * articulated characters", Game Developers Conference) and the tree solved
 * again, at most once more per newly locked axis (the caps' loop). True when
 * any axis was newly locked.
 */
export function prepareXpbdArticulationMotorsLock(
  h: number,
): (
  tree: AutoMovieEngineXpbdArticulation.ITree,
  response: AutoMovieEngineXpbdArticulation.IResponse,
) => boolean {
  return (tree, response) => {
    let locked: boolean = false;
    tree.edges.forEach(
      (edge: AutoMovieEngineXpbdArticulation.IEdge, e: number): void => {
        const joint: AutoMovieEngineXpbdJoint = edge.joint;
        const relative: IAutoMovieQuaternion = joint.relation();
        const angles: readonly number[] | undefined =
          joint.chart !== undefined &&
          joint.joint.range === undefined &&
          edge.axes.some(
            (axis) => axis.locked !== true && axis.fixed === undefined,
          )
            ? joint.chart.nearest(relative)
            : undefined;
        edge.axes.forEach(
          (axis: AutoMovieEngineXpbdArticulation.IAxis, k: number): void => {
            if (axis.locked === true || axis.fixed !== undefined) return;
            const fixed: AutoMovieEngineXpbdJoint.IAxis = joint.axes[k]!;
            const q: number | null = fixed.coordinate(relative, angles);
            const rate: number = axis.present + response.rates[e]![k]!;
            if (q !== null && fixed.reaches(q + rate * h)) {
              axis.locked = true;
              locked = true;
            }
          },
        );
      },
    );
    return locked;
  };
}
