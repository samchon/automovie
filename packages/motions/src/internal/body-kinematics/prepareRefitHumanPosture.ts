import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanPostureRoute } from "./IHumanPostureRoute";
import type { IHumanPostureRefit } from "./prepare-refit-human-posture/IHumanPostureRefit";
import type { IStage } from "./prepare-refit-human-posture/IStage";
import type { SeededAt } from "./prepare-refit-human-posture/SeededAt";
import { advance } from "./prepare-refit-human-posture/advance";
import { prepareRival } from "./prepare-refit-human-posture/prepareRival";
import { prepareSeededAt } from "./prepare-refit-human-posture/prepareSeededAt";
import { ridesSide } from "./prepare-refit-human-posture/ridesSide";
import { prepareAdmitHumanLimbPose } from "./prepareAdmitHumanLimbPose";
import { prepareApplyHumanLimbFit } from "../limb-chain-placement/prepareApplyHumanLimbFit";
import { prepareOrderHumanLimbs } from "../limb-chain-placement/prepareOrderHumanLimbs";
import { prepareFitted as humanLimbPairPrepareFitted } from "./human-limb-pair/prepareFitted";
import type { IFitted as IHumanLimbPairFitted } from "./human-limb-pair/IFitted";

/**
 * Fit one person's already placed pose in attachment order, with independent
 * arms handled by the same coupled pair solver. The FK reader is prepared once
 * before the loop when a goal without a planned seed needs it; an explicit
 * parent may lend its reader within the same person evaluation. Reader
 * snapshots never enter returned poses, seeds or values. Every limb fit is
 * solved directly (`applyHumanLimbFit`); a route differs only in whether the
 * pose is the assembly's own, whose admission is known, in the limb fit's
 * solver policy and in the paired arms' assessment (`IHumanPostureRoute`).
 * Parameter body: The performer's body.
 * Parameter route: How the limbs are solved; the ordinary refit of any pose
 * when absent.
 * Returns: The reader of the pose, seeds and values, untouched records the
 * input's, with the single-limb fits it already prepared for this body.
 */
export function prepareRefitHumanPosture(
  body: IAutoMovieMotionHumanBody,
  route: Pick<IHumanPostureRoute, "assembled" | "ownedPairJoints" | "policy"> = {},
): IHumanPostureRefit {
  const assembled: boolean = route.assembled ?? false;
  const policy: NonNullable<IHumanPostureRoute["policy"]> =
    route.policy ?? "ordinary";
  const admit = prepareAdmitHumanLimbPose(body);
  const order = prepareOrderHumanLimbs();
  const fittedPair = humanLimbPairPrepareFitted(body);
  const single: IHumanPostureRefit["single"] = {
    leftArm: prepareApplyHumanLimbFit(body, "leftArm", policy),
    rightArm: prepareApplyHumanLimbFit(body, "rightArm", policy),
    leftLeg: prepareApplyHumanLimbFit(body, "leftLeg", policy),
    rightLeg: prepareApplyHumanLimbFit(body, "rightLeg", policy),
  };
  const planned: Record<AutoMovieHumanLimb, SeededAt> = {
    leftArm: prepareSeededAt(body, "leftArm"),
    rightArm: prepareSeededAt(body, "rightArm"),
    leftLeg: prepareSeededAt(body, "leftLeg"),
    rightLeg: prepareSeededAt(body, "rightLeg"),
  };
  const leftRival = prepareRival(body, "leftArm");
  const rightRival = prepareRival(body, "rightArm");
  function refit(
    pose: IAutoMoviePose,
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    near: IAutoMovieMotionHumanResolveHumanPosture.INear,
    live: Pick<IHumanPostureRoute, "assess" | "incumbents"> = {},
  ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
    if (
      limbs.leftLeg === undefined &&
      limbs.rightLeg === undefined &&
      limbs.leftArm === undefined &&
      limbs.rightArm === undefined
    )
      return { pose, seeds: {}, values: {} };
    const solved: boolean = (
      Object.values(limbs) as (IAutoMovieHumanLimbGoal | undefined)[]
    ).some(
      (goal: IAutoMovieHumanLimbGoal | undefined): boolean =>
        goal !== undefined && goal.seed === undefined,
    );

    // The limbs are fitted in turn on one pose, each fit's pose the last
    // one's with that limb's solved records, so the whole pose is admitted
    // once, by the first fit that reads it.
    //
    // A pose the assembly just made holds one record a bone, each with the
    // bone's own name and three angles, so its admission has nothing to
    // refuse and is not run. The root is read by every fit's own reduced pose.
    if (solved && !assembled) admit(pose);
    const { leftArm, rightArm } = limbs;
    const paired: boolean =
      leftArm !== undefined &&
      rightArm !== undefined &&
      leftArm.seed === undefined &&
      rightArm.seed === undefined &&
      !ridesSide(leftArm, "right") &&
      !ridesSide(rightArm, "left");
    const start: IStage = {
      pose,
      seeds: {},
      values: {},
      placed: [
        ...(leftArm === undefined ? (["left"] as const) : []),
        ...(rightArm === undefined ? (["right"] as const) : []),
      ],
    };
    const { placed: _placed, ...fit } = order(limbs).reduce(
      (at: IStage, limb: AutoMovieHumanLimb): IStage => {
        const goal: IAutoMovieHumanLimbGoal | undefined = limbs[limb];
        if (goal === undefined) return at;

        // A goal that carries its law's own planned seed
        // (`IAutoMovieHumanLimbGoal.seed`) places its limb there in closed
        // form, over any seed the reader continues, with no search: the plan
        // is the one model every reader of the goal shares, and it stands by
        // the plan's construction.
        if (goal.seed !== undefined) {
          const seeded: IAutoMovieSeededChainFit | null = planned[limb](
            at.pose,
            goal,
            goal.seed,
          );
          if (seeded === null)
            throw new Error(
              `the ${limb}'s planned seed places no hinged chain at its goal`,
            );
          return advance(at, limb, seeded);
        }
        if (paired && limb === "leftArm") return pair(at, "left");
        if (paired && limb === "rightArm") return pair(at, "right");
        const rival: IAutoMovieVector3 | undefined =
          limb === "leftArm"
            ? rightArm === undefined || at.placed.includes("right")
              ? undefined
              : rightRival(at.pose, rightArm)
            : limb === "rightArm"
              ? leftArm === undefined || at.placed.includes("left")
                ? undefined
                : leftRival(at.pose, leftArm)
              : undefined;
        return advance(
          at,
          limb,
          single[limb](
            at.pose,
            goal,
            at.placed,
            rival,
            near[limb],
            true,
            live.incumbents?.[limb] ?? undefined,
          ),
        );
      },
      start,
    );
    return fit;

    // Both arms are solved together at the first of them.
    function pair(at: IStage, side: AutoMovieHumanSide): IStage {
      if (at.placed.length !== 0)
        return { ...at, placed: [...at.placed, side] };
      const pair: IHumanLimbPairFitted = fittedPair(
        at.pose,
        { left: leftArm!, right: rightArm! },
        {
          ...(near.leftArm === undefined ? {} : { left: near.leftArm }),
          ...(near.rightArm === undefined ? {} : { right: near.rightArm }),
        },
        live.assess,
      );
      return {
        pose: pair.pose,
        seeds: {
          ...at.seeds,
          leftArm: pair.seeds.left,
          rightArm: pair.seeds.right,
        },
        values: {
          ...at.values,
          leftArm: pair.values.left,
          rightArm: pair.values.right,
        },
        placed: [...at.placed, side],
      };
    }
  }
  return Object.assign(refit, { single });
}
