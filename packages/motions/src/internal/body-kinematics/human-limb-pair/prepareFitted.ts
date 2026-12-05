import type { IAutoMovieMotionHumanBody, IAutoMoviePose, AutoMovieHumanSide, IAutoMovieHumanLimbGoal, IAutoMovieSwivelNear } from "@automovie/interface";
import { HumanLimbVanishedRefusal } from "../../limb-chain-placement/HumanLimbVanishedRefusal";
import { compareHumanLimbPair } from "../../limb-chain-placement/compareHumanLimbPair";
import { mirrorHumanLimbGoal } from "../../bone-symmetry/mirrorHumanLimbGoal";
import { prepareCompareHumanLimbPair } from "../../limb-chain-placement/prepareCompareHumanLimbPair";

import type { Assessment as HumanLimbPairAssessment } from "./Assessment";
import type { IFitted as IHumanLimbPairFitted } from "./IFitted";
import { prepareSolved } from "./prepareSolved";
import { mirrored as humanArmMirrorMirrored } from "../../arm-trajectory/human-arm-mirror/mirrored";

/*
 * Two arms with goals fitted as one coupled problem, symmetric in the two arms
 * by construction.
 *
 * Each arm is first fitted on its own (`applyHumanLimbFit`), the other arm only
 * a coming wrist, so neither fit depends on the other's. Arms whose fits keep
 * clear of each other (`HumanArmClearance.overshoot` against the other arm's
 * segments alone) are done: their fits are independent and need no order. Arms
 * that meet are solved together, the still configuration of both arms
 * (`HumanArmTrajectoryModel`, the two arms' probes kept clear of each other)
 * drawn to the two independent fits, each hand held on its goal, by the
 * trajectory's own optimiser. Arms both placed at a prescribed swivel trajectory (a
 * display read of a trajectory or an anchor whose swivels the coupled solve left)
 * are decoupled: each hand's goal is the plan's own contact frame at that
 * second and each arm its own closed-form fit, so the coupled solve runs only
 * where the trajectory is made.
 *
 * The coupled solve is computed on a canonical representative of the pair and
 * its mirror image: of the posture and its mirror, the one whose inputs
 * serialise first, the other read as its mirror. A posture and its mirror image
 * so solve one problem and give mirror images to the bit, and a posture that is
 * its own mirror image is its own representative.
 *
 * Each arm's own fit may continue a nearby one (`IAutoMovieSwivelNear`), and
 * reports the seed it was chosen at; arms solved together report the swivel and
 * branch their coupled configuration sits at, so a placement prescribed there
 * reproduces it in closed form. Either representative solves an arm the same
 * way, as the right arm in its own side's frame (`fitHumanLimb`), so an
 * arm's seed and its `near` are that arm's whichever representative is taken.
 */

/**
 * The pose with both arms fitted.
 * Parameter body: The body.
 * Parameter ownedJoints: Whether the binding makes fresh joint records.
 * Returns: The reader, at the pose before the arms, its legs fitted, each
 * arm's goal and each arm's nearby fit to continue, if any, of the pose with
 * both arms fitted, and the seed each arm's own fit was chosen at.
 */
export function prepareFitted(
  body: IAutoMovieMotionHumanBody,
  ownedJoints: boolean = false,
): (
  pose: IAutoMoviePose,
  goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
  near?: Readonly<Partial<Record<AutoMovieHumanSide, IAutoMovieSwivelNear>>>,
  assess?: HumanLimbPairAssessment,
) => IHumanLimbPairFitted {
  const solved: ReturnType<typeof prepareSolved> = prepareSolved(body);
  const compare: typeof compareHumanLimbPair = ownedJoints
    ? prepareCompareHumanLimbPair(body.skeleton.bones.map(({ bone }) => bone))
    : compareHumanLimbPair;
  return (
  pose: IAutoMoviePose,
  goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
  near: Readonly<
    Partial<Record<AutoMovieHumanSide, IAutoMovieSwivelNear>>
  > = {},
  assess?: HumanLimbPairAssessment,
): IHumanLimbPairFitted => {
    const mirrored: IAutoMoviePose = humanArmMirrorMirrored({
      pose,
      others: [],
    }).pose;
    const image: Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal> = {
      left: mirrorHumanLimbGoal(goals.right),
      right: mirrorHumanLimbGoal(goals.left),
    };
  // Whole keys preserve every original getter/toJSON observation and key.
    if (compare(pose, goals, mirrored, image) <= 0)
    return solved(pose, goals, near, assess);
  // The image's left arm is this pose's right arm, solved alike.
    let out: IHumanLimbPairFitted;
    try {
      out = solved(
      mirrored,
      image,
      {
        ...(near.right === undefined ? {} : { left: near.right }),
        ...(near.left === undefined ? {} : { right: near.left }),
      },
      assess,
      ownedJoints,
    );
    } catch (error) {
      throw HumanLimbVanishedRefusal.reflected(error);
    }
    return {
      pose: humanArmMirrorMirrored({ pose: out.pose, others: [] }).pose,
      seeds: { left: out.seeds.right, right: out.seeds.left },
      values: { left: out.values.right, right: out.values.left },
    };
  };
}
