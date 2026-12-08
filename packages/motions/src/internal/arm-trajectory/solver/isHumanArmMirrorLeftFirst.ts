import type { IHumanArmTrajectoryContextProblem } from "../kinematics/IHumanArmTrajectoryContextProblem";
import { compareHumanArmProblem } from "../mirror-order/compareHumanArmProblem";

/**
 * Whether an arms' problem is solved in the mirror image of its world: of a
 * problem and its mirror image, the one later in the problems' total order
 * (`compareHumanArmProblem`) is solved as the mirror of the other, so mirrored
 * scenes give mirrored arms to the bit. The order is strict between a problem
 * and its distinct image and reverses when the two are exchanged, so of the
 * two exactly one is solved as itself; a problem equal to its image is its
 * own representative.
 *
 * A problem whose image leads with the other side, as the trajectory's own
 * mirror does (`mirrorHumanArmTrajectory`, each arm to the other side in
 * order), is told by its leading side alone, and its image is not built: a
 * left arm alone, and a pair listed left first, are solved as their mirrors.
 * The pair fit gives its image listed right first, as it lists its own
 * problem, so the two are told by their bases and arms under the typed
 * IEEE 754-2019 §5.10 total order and lexicographic sequence comparison
 * (LLVM `llvmorg-20.1.0`,
 * `libcxx/include/__algorithm/lexicographical_compare.h`, Apache-2.0).
 *
 * Parameter problem: The problem.
 * Parameter image: The problem's mirror image as its solver lists it; the
 *   trajectory's own mirror, which leads with the other side, when absent.
 * Returns: Whether the image orders first, so the problem is solved as the
 *   mirror of its image.
 */
export function isHumanArmMirrorLeftFirst(
  problem: Pick<IHumanArmTrajectoryContextProblem, "arms" | "bases">,
  image?: () => Pick<IHumanArmTrajectoryContextProblem, "arms" | "bases">,
): boolean {
  if (image === undefined) return problem.arms[0]!.side === "left";
  return compareHumanArmProblem(problem, image()) > 0;
}
