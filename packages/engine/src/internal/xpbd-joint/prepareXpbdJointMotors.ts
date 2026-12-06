import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { prepareXpbdArticulationMotors } from "../xpbd-articulation/prepareXpbdArticulationMotors";
import { prepareXpbdLoopMotorClamp } from "./prepareXpbdLoopMotorClamp";
import type { prepareXpbdLoopMotors } from "./prepareXpbdLoopMotors";

/**
 * Prepare the velocity pass of the joints' motors. Every articulation's motors are
 * solved at once over its tree (`solveXpbdArticulation`). A joint outside the
 * forest (closing a loop, or with a kinematic child) has its motor rows
 * solved together with its own attachment's three velocity rows: unknowns are
 * the attachment impulse `p` and one angular impulse `mu_i` per motor axis
 * `a_i`, the attachment rows ask the anchors' relative velocity to vanish,
 * and each motor row is the backward-Euler damper `mu_i = h c_i (s_i - v_i')`
 * on the axis's relative angular velocity after the impulse, `v_i' + mu_i /
 * (h c_i) = s_i`. A motor whose impulse exceeds its cap `tau_i h` is held at
 * the cap and the rest re-solved.
 * @param h The substep, seconds.
 * @returns One pass over the tree roots and joints outside the forest, in
 * creation order, with the contacts holding each tree at its supports. A root body
 * carries the task its tree's supports should meet
 * (`AutoMovieEngineXpbdBody.rootTask`) and their cascade's warm start, kept
 * across steps (`AutoMovieEngineXpbdBody.activeSet`).
 */
export function prepareXpbdJointMotors(
  h: number,
): (
  roots: readonly AutoMovieEngineXpbdArticulation.INode[],
  loops: readonly ReturnType<typeof prepareXpbdLoopMotors>[],
  patches: AutoMovieEngineXpbdWorld.IPatches,
) => void {
  const clamp = prepareXpbdLoopMotorClamp(h);
  const trees: ReturnType<typeof prepareXpbdArticulationMotors> =
    prepareXpbdArticulationMotors(h);
  return (roots, loops, patches): void => {
    trees(roots, patches);
    for (const loop of loops) loop(h, clamp);
  };
}
