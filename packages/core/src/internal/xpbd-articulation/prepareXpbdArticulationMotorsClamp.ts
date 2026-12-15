import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";
import { prepareXpbdJointMotorCap } from "../xpbd-joint/prepareXpbdJointMotorCap";

/**
 * Hold every free motor whose impulse `b - h c qd'` exceeds its cap on that
 * impulse's direction at the cap; true when any was newly held.
 */
export function prepareXpbdArticulationMotorsClamp(
  h: number,
): (
  tree: AutoMovieCoreXpbdArticulation.ITree,
  factored: AutoMovieCoreXpbdArticulation.IFactor,
  response: AutoMovieCoreXpbdArticulation.IResponse,
) => boolean {
  const capOf: (
    motor: AutoMovieCoreXpbdJoint.IMotor,
    impulse: number,
  ) => number = prepareXpbdJointMotorCap(h);
  return (tree, factored, response) => {
    let clamped: boolean = false;
    tree.edges.forEach(
      (edge: AutoMovieCoreXpbdArticulation.IEdge, e: number): void => {
        const f: AutoMovieCoreXpbdArticulation.IEdgeFactor =
          factored.edges[e]!;
        edge.axes.forEach(
          (axis: AutoMovieCoreXpbdArticulation.IAxis, k: number): void => {
            if (
              axis.motor === undefined ||
              axis.fixed !== undefined ||
              axis.locked === true
            )
              return;
            const mu: number =
              f.impulse[k]! - f.damping[k]! * response.rates[e]![k]!;
            const cap: number = capOf(axis.motor, mu);
            if (Math.abs(mu) > cap) {
              axis.fixed = Math.sign(mu) * cap;
              clamped = true;
            }
          },
        );
      },
    );
    return clamped;
  };
}
