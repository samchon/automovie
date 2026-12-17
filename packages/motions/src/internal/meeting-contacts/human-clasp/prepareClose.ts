import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareCloseHumanGrip } from "../../grasp-target/prepareCloseHumanGrip";
import { bones as humanClaspClearanceBones } from "../human-clasp-clearance/bones";
import type { IChoice as IHumanClaspChoice } from "./IChoice";
import type { IHand as IHumanClaspHand } from "./IHand";
import { prepareColliders } from "./prepareColliders";

/**
 * Close one partner's digits round the other's hand at the clasp.
 *
 *   The two hands close in the order of their subject ids: the first closes
 *   from its open hand on the second's open hand, and the second then closes
 *   on the first's closed hand, so neither hand's digits end inside the
 *   other's (the curl stops each phalanx on what it meets). Both partners
 *   compute both closures from the same choice, so each shows the hand the
 *   other closed on.
 *
 * @param side The shaking hand of both.
 * @param mine This person's hand.
 * @param theirs The partner's hand.
 * @returns From the clasp, this person's closed digit angles, clinical
 *   degrees.
 */
export function prepareClose(
  side: AutoMovieHumanSide,
  mine: IHumanClaspHand,
  theirs: IHumanClaspHand,
): (choice: IHumanClaspChoice) => IAutoMovieMotionHumanPosture["joints"] {
  const swapped: boolean = theirs.subject < mine.subject;
  const [one, two]: [IHumanClaspHand, IHumanClaspHand] = swapped
    ? [theirs, mine]
    : [mine, theirs];
  const requested: readonly AutoMovieHumanoidBone[] =
    humanClaspClearanceBones(side);
  // The first hand always closes. Only the second subject closes again, on
  // the first hand closed, so only it prepares that closure (#4683): a
  // subject that closes first neither builds the second grip nor reads the
  // first hand's closed colliders, as Ceres scopes a shared evaluation to the
  // inputs that need it (ceres-solver@70d6efc7c7
  // `include/ceres/evaluation_callback.h` `PrepareForEvaluation`).
  const collidersTwo: ReturnType<typeof prepareColliders> = prepareColliders(
    two.body,
  );
  const closeOne: ReturnType<typeof prepareCloseHumanGrip> =
    prepareCloseHumanGrip(one.body, side, "power", "partner");
  const readTwo: ReturnType<typeof preparePoseBones> = preparePoseBones(
    two.body,
    requested,
  );
  if (!swapped)
    return (
      choice: IHumanClaspChoice,
    ): IAutoMovieMotionHumanPosture["joints"] =>
      closeOne(
        choice.mine.shown,
        collidersTwo(readTwo(choice.theirs.pose)),
        one.offered,
      ).joints;
  const collidersOne: ReturnType<typeof prepareColliders> = prepareColliders(
    one.body,
  );
  const closeTwo: ReturnType<typeof prepareCloseHumanGrip> =
    prepareCloseHumanGrip(two.body, side, "power", "partner");
  const readOne: ReturnType<typeof preparePoseBones> = preparePoseBones(
    one.body,
    requested,
  );
  return (
    choice: IHumanClaspChoice,
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const a: IAutoMovieMotionHumanGrasp.IReach = choice.theirs;
    const b: IAutoMovieMotionHumanGrasp.IReach = choice.mine;
    const first: IAutoMovieMotionHumanPosture["joints"] = closeOne(
      a.shown,
      collidersTwo(readTwo(b.pose)),
      one.offered,
    ).joints;
    const closed: IAutoMoviePose = {
      ...a.pose,
      joints: [
        ...a.pose.joints.filter(
          (j: IAutoMovieJointPose): boolean => first[j.bone] === undefined,
        ),
        ...(
          Object.entries(first) as [
            AutoMovieHumanoidBone,
            readonly [number, number, number],
          ][]
        ).map(
          ([bone, angles]): IAutoMovieJointPose => ({
            bone,
            flexion: angles[0],
            abduction: angles[1],
            twist: angles[2],
          }),
        ),
      ],
    };
    return closeTwo(b.shown, collidersOne(readOne(closed)), two.offered)
      .joints;
  };
}
