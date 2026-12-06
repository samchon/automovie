import type { IAutoMovieMotionHumanBody, IAutoMoviePose, AutoMovieHumanSide, IAutoMovieHumanLimbGoal, IAutoMovieSwivelNear } from "@automovie/interface";
import { HumanLimbVanishedRefusal } from "../../limb-chain-placement/HumanLimbVanishedRefusal";
import { mirrorHumanLimbGoal } from "../../bone-symmetry/mirrorHumanLimbGoal";
import { isHumanArmMirrorLeftFirst } from "../../arm-trajectory/solver/isHumanArmMirrorLeftFirst";
import { compareHumanLimbPair } from "../../limb-chain-placement/compareHumanLimbPair";

import type { Assessment as HumanLimbPairAssessment } from "./Assessment";
import type { IFitted as IHumanLimbPairFitted } from "./IFitted";
import type { ISolved } from "./ISolved";
import { prepareSolved } from "./prepareSolved";
import { mirrored as humanArmMirrorMirrored } from "../../arm-trajectory/human-arm-mirror/mirrored";

/**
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
 * Each arm's own fit solves it as the right arm in its own side's frame
 * (`fitHumanLimb`), so a posture and its mirror image give mirror images of
 * those fits. Only the coupled solve depends on the arms' order: of the posture
 * and its mirror image, the one first in the inputs' total order
 * (`compareHumanLimbPair`) is solved and the other read as its mirror, so a
 * posture and its mirror image give mirror images to the bit. Inputs that tie
 * are told apart by their coupled problems (`isHumanArmMirrorLeftFirst`), and a
 * posture that is its own mirror image is its own representative. The image is
 * built only where the arms meet, and solved only where it comes first or the
 * inputs tie.
 *
 * Each arm's own fit may continue a nearby one (`IAutoMovieSwivelNear`), and
 * reports the seed it was chosen at; arms solved together report the swivel and
 * branch their coupled configuration sits at, so a placement prescribed there
 * reproduces it in closed form. An arm's seed and its `near` are that arm's
 * whichever problem is solved.
 *
 * Parameter body: The body.
 * Returns: The reader, at the pose before the arms, its legs fitted, each
 * arm's goal and each arm's nearby fit to continue, if any, of the pose with
 * both arms fitted, and the seed each arm's own fit was chosen at.
 */
export function prepareFitted(
  body: IAutoMovieMotionHumanBody,
): (
  pose: IAutoMoviePose,
  goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
  near?: Readonly<Partial<Record<AutoMovieHumanSide, IAutoMovieSwivelNear>>>,
  assess?: HumanLimbPairAssessment,
) => IHumanLimbPairFitted {
  const solved: ReturnType<typeof prepareSolved> = prepareSolved(body);
  return (
    pose: IAutoMoviePose,
    goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
    near: Readonly<
      Partial<Record<AutoMovieHumanSide, IAutoMovieSwivelNear>>
    > = {},
    assess?: HumanLimbPairAssessment,
  ): IHumanLimbPairFitted => {
    const own: ISolved = solved(pose, goals, near, assess !== undefined, false);
    if (own.coupled === false) {
      if (own.reading !== undefined) assess?.inspect(own.reading);
      return own.fitted;
    }
    // The image's left arm is this pose's right arm, solved alike.
    const reflected: IAutoMoviePose = humanArmMirrorMirrored({
      pose,
      others: [],
    }).pose;
    const mirroredGoals: Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal> = {
      left: mirrorHumanLimbGoal(goals.right),
      right: mirrorHumanLimbGoal(goals.left),
    };
    // A posture first in the inputs' order is its own representative, and its
    // image is not solved.
    const order: number = compareHumanLimbPair(
      pose,
      goals,
      reflected,
      mirroredGoals,
    );
    if (order < 0) return own.finish(assess);
    let image: ISolved;
    try {
      image = solved(
        reflected,
        mirroredGoals,
        {
          ...(near.right === undefined ? {} : { left: near.right }),
          ...(near.left === undefined ? {} : { right: near.left }),
        },
        assess !== undefined,
        true,
      );
    } catch (error) {
      throw HumanLimbVanishedRefusal.reflected(error);
    }
    const coupled: ISolved = image;
    // An image whose arms stand where this pose's meet is no mirror image of
    // it to the bit; the pose is solved as it is. Inputs that tie are told
    // apart by their coupled problems.
    if (
      coupled.coupled === false ||
      (order === 0 &&
        !isHumanArmMirrorLeftFirst(own.problem, () => coupled.problem))
    )
      return own.finish(assess);
    let out: IHumanLimbPairFitted;
    try {
      out = coupled.finish(assess);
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
