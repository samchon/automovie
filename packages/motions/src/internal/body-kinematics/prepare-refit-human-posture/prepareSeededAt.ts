import type { AutoMovieCoreMotionKinematics } from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanLimbChain } from "../../limb-chain-placement/humanLimbChain";
import { prepareFitHumanLimbContact } from "../../limb-chain-placement/prepareFitHumanLimbContact";
import { prepareHumanLimbAt } from "../../limb-chain-placement/prepareHumanLimbAt";
import { prepareHumanLimbFit } from "../../limb-chain-placement/prepareHumanLimbFit";
import type { SeededAt } from "./SeededAt";

/**
 * A seeded limb placed in closed form at its goal (`prepareHumanLimbAt`). A goal
 * with a contact keeps that contact where the goal puts it when the range
 * turns the end off the goal's rotation, by the same re-aim a searched fit
 * takes (`fitHumanLimbContact`), each pass placing the limb again at the seed:
 * a foot whose ankle cannot hold it level on a peg pivots on its ball. The
 * limb is prepared once for all its passes (`prepareHumanLimbAt`), each
 * placement the same to the bit as one prepared alone.
 */
export function prepareSeededAt(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): SeededAt {
  const at = prepareHumanLimbAt(body, limb);
  const side: AutoMovieHumanSide =
    limb === "leftArm" || limb === "leftLeg" ? "left" : "right";
  const reflected: ReturnType<typeof prepareHumanLimbFit> | undefined =
    side === "left"
      ? prepareHumanLimbFit(body, humanLimbChain(limb))
      : undefined;
  const leg: boolean = limb === "leftLeg" || limb === "rightLeg";
  const contact = prepareFitHumanLimbContact(side, leg);
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    seed: NonNullable<IAutoMovieHumanLimbGoal["seed"]>,
  ): IAutoMovieSeededChainFit | null => {
    let source: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace | undefined;
    const place: ReturnType<typeof at> = at(
      pose,
      goal,
      (
        workspace: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace,
      ): void => {
        source = workspace;
      },
    );
    const first: IAutoMovieSeededChainFit | null = place(
      goal.point,
      seed.swivel,
      seed.branch,
    );
    if (
      first === null ||
      goal.contact === undefined ||
      goal.rotation === undefined ||
      goal.on !== undefined
    )
      return first;

    // A pass that places no chain gives the pass before it, of this one read.
    let last: IAutoMovieSeededChainFit = first;
    return contact(
      reflected === undefined ? source! : reflected(pose, goal),
      goal,
      (point: IAutoMovieVector3): IAutoMovieSeededChainFit => {
        if (point === goal.point) return first;
        last = place(point, seed.swivel, seed.branch) ?? last;
        return last;
      },
    );
  };
}
