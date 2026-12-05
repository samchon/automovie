import type { AutoMovieHumanSide, IAutoMovieMotionHumanPosture, AutoMovieHumanoidBone, IAutoMovieMotionHumanGrasp, IAutoMoviePose, IAutoMovieJointPose } from "@automovie/interface";
import { prepareCloseHumanGrip } from "../../grasp-target/prepareCloseHumanGrip";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";

import type { IHand as IHumanClaspHand } from "./IHand";
import type { IChoice as IHumanClaspChoice } from "./IChoice";
import { bones as humanClaspClearanceBones } from "../human-clasp-clearance/bones";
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
  const collidersOne: ReturnType<typeof prepareColliders> = prepareColliders(
    one.body,
  );
  const collidersTwo: ReturnType<typeof prepareColliders> = prepareColliders(
    two.body,
  );
  const closeOne: ReturnType<typeof prepareCloseHumanGrip> =
    prepareCloseHumanGrip(one.body, side, "power");
  const closeTwo: ReturnType<typeof prepareCloseHumanGrip> =
    prepareCloseHumanGrip(two.body, side, "power");
  const readOne: ReturnType<typeof preparePoseBones> = preparePoseBones(
    one.body,
    requested,
  );
  const readTwo: ReturnType<typeof preparePoseBones> = preparePoseBones(
    two.body,
    requested,
  );
  return (choice: IHumanClaspChoice): IAutoMovieMotionHumanPosture["joints"] => {
    const [a, b]: [
      IAutoMovieMotionHumanGrasp.IReach,
      IAutoMovieMotionHumanGrasp.IReach,
    ] = swapped ? [choice.theirs, choice.mine] : [choice.mine, choice.theirs];
    const first: IAutoMovieMotionHumanPosture["joints"] = closeOne(
      a.shown,
      collidersTwo(readTwo(b.pose)),
      one.offered,
    ).joints;
    if (!swapped) return first;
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
    return closeTwo(
      b.shown,
      collidersOne(readOne(closed)),
      two.offered,
    ).joints;
  };
}
