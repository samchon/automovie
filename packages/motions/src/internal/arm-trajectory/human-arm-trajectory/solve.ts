import type { IAutoMovieMotionHumanArmTrajectory } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IAdmittedHumanArmTrajectory } from "../solver/IAdmittedHumanArmTrajectory";
import { mirrorHumanArmRefusal } from "../../bone-symmetry/mirrorHumanArmRefusal";
import { planHumanArmTrajectory } from "../solver/planHumanArmTrajectory";

import type { IProblem as IHumanArmTrajectoryProblem } from "./IProblem";
import type { IMirrorTold as IHumanArmTrajectoryMirrorTold } from "./IMirrorTold";
import type { ISolved as IHumanArmTrajectorySolved } from "./ISolved";

/*
 * A performer's arms over one action as one trajectory optimisation, in
 * TrajOpt's formulation (Schulman et al. 2014, "Motion planning with sequential
 * convex optimization and convex collision checking", IJRR 33:1251): the arms'
 * joint-space knots over the reach, the hold and the return are the variables,
 * the objective and the constraints are `HumanArmTrajectoryModel`'s, and the
 * problem is solved by penalty sequential convex optimisation with a trust
 * region (TrajOpt's Algorithm 1, `HumanArmOptimiser`) from a laid trajectory or
 * from a seed whose hold is solved by inverse kinematics and whose reach and
 * return are a sampling planner's clear paths (`HumanArmSeed`). The knots are
 * few, and the trajectory played back between them is admitted by the model's
 * own reading of the knots and of every frame between them, the solve's own
 * last reading (`HumanArmTrajectoryEvaluate`). Two arms that move over one span
 * are one problem, their probes kept clear of each other as they both move:
 * planning one after the other is incomplete where their paths are coupled
 * (Erdmann and Lozano-Perez 1987, Algorithmica 2:477). A problem whose first
 * arm is the left is solved as its mirror image (`HumanArmTrajectoryMirror`),
 * so mirrored scenes give mirrored paths. A problem still infeasible at the
 * last penalty is refused.
 */

/**
 * Solve the problem on its knots and admit it on the frame grid.
 *
 * A refused trajectory's hold whose hand pose its law prescribes is tracked frame
 * by frame on the swivel first, and needs no solve. The knots stay few, a
 * moving site held at every frame through their interpolant. The trajectory
 * is then optimised on the knots, its clearance read at the knots and through
 * every frame between them, so its own last reading admits or refuses the
 * path played; only an interval whose trajectory fails between clear knots is
 * split and the path solved again from itself, never to reach a miss at the
 * knots themselves.
 * Parameter read: The problem on given waypoints' seconds.
 * Parameter times: The first knots' seconds, ascending, each taken to the frame
 * grid's nearest instant: knots are grid instants, so a stretch refined to
 * the end is bounded at the very instants it is admitted at, and the
 * admission there is the knots' own evaluation.
 * Parameter trajectory: A laid trajectory the model refused (`admitted`): where its
 * reading is given, only the stretches about the instants it fails at are
 * optimised, each once, from the trajectory and between two of its instants
 * held fixed, the rest of the trajectory kept, and a stretch refused refuses
 * the span; where the trajectory carries no reading (a stretch cut from one),
 * the whole span is solved once from it at the knots; the sampling
 * planner's seed (`HumanArmSeed`) on a grid of thirtieths of a second when
 * absent.
 * Parameter warm: An earlier solution of this action on this span's seconds
 * (`ISolved.state`, retimed by the caller where the span changed): tried
 * first as it stands and returned where the model admits it, and the one
 * solve's start at its penalty where no trajectory was read. Any state is safe
 * to give: nothing of it is trusted.
 * Parameter stretches: Whether the span is its law's own, lengthened by a replan
 * at a slower tempo; a laid trajectory refused only for its speed is then
 * handed back for the span it needs before any optimisation. False for a
 * span a meeting fixes.
 * Parameter told: Where the plan tells whether it read the mirror image and, with
 * a `duration` refusal, the solution it was reached at
 * (`IMirrorTold.state`); a fresh record when absent.
 * Returns: Each arm's trajectory, in the problem's order, and the solution.
 * When no trajectory meets the constraints at its
 * knots and on the frame grid.
 */
export function solve(
  read: (times: readonly number[]) => IHumanArmTrajectoryProblem,
  times: readonly number[],
  trajectory?: IAdmittedHumanArmTrajectory,
  warm?: IAutoMovieMotionHumanArmTrajectory.IState,
  stretches: boolean = false,
  told: IHumanArmTrajectoryMirrorTold = { flip: false },
): IHumanArmTrajectorySolved {
  // A problem solved in its mirror image refuses in the mirror's names,
  // told here in the author's (`mirrorHumanArmRefusal`).
  try {
    return planHumanArmTrajectory(
      read,
      times,
      trajectory,
      warm,
      stretches,
      told,
    );
  } catch (error) {
    if (told.flip && error instanceof AutoMovieMotionHumanRefusal)
      throw mirrorHumanArmRefusal(error);
    throw error;
  }
}
