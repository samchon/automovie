import type { IPreparedCrawlKneeling } from "./IPreparedCrawlKneeling";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieVector3,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";
import { prepareCrawlHipsOverKnees } from "./prepareCrawlHipsOverKnees";
import {
  prepareHumanFramePoint,
} from "../../../posture/internal/prepareHumanFramePoint";
import type { ICrawlTuckedFoot } from "./ICrawlTuckedFoot";
import { prepareHumanFootAt } from "../../../posture/internal/prepareHumanFootAt";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/*
 * The posture on hands and knees with each limb at a place and the hips' middle
 * `level` metres along, each hip joint a thigh from its knee
 * (`crawlFrame.prepareOver`): on the way down the hips sit `back` behind and the trunk
 * leans by `lean` of its pitch, each tucked foot follows its knee on its toes,
 * and the palms are laid on their places unless `palms` is false.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `kneeling`.
 */
export function crawlKneeling(
  prepared: IPreparedCrawlKneeling,
): (
  posture: IAutoMovieMotionHumanPosture,
  at: Readonly<Record<IAutoMovieMotionHumanCrawl.Limb, IAutoMovieVector3>>,
  level: number,
  back: number,
  lean: number,
  palms?: boolean,
) => IAutoMovieMotionHumanPosture {
  const {
    m,
    frame,
    forward,
    nominal,
    separation,
    pitch,
    posed,
    rootFor,
    tucks,
    placements,
    footContacts,
    laid,
  }: IPreparedCrawlKneeling = prepared;
  const over: ReturnType<typeof prepareCrawlHipsOverKnees> =
    prepareCrawlHipsOverKnees(
      m.thigh,
      forward,
      { left: nominal.leftKnee.z, right: nominal.rightKnee.z },
      separation,
    );
  const posedAt: ReturnType<typeof posed> = posed(pitch);
  const point = prepareHumanFramePoint(frame);
  const left = prepareLeg(tucks.left, placements.left, footContacts.left);
  const right = prepareLeg(tucks.right, placements.right, footContacts.right);
  return (
    posture: IAutoMovieMotionHumanPosture,
    at: Readonly<Record<IAutoMovieMotionHumanCrawl.Limb, IAutoMovieVector3>>,
    level: number,
    back: number,
    lean: number,
    palms: boolean = true,
  ): IAutoMovieMotionHumanPosture => {
    const knees: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: at.leftKnee,
      right: at.rightKnee,
    };
    const hips: ReturnType<ReturnType<typeof prepareCrawlHipsOverKnees>> = over(
      point({ x: 0, y: 0, z: level - back }),
      knees,
      lean * pitch,
    );
    const target: IAutoMovieMotionHumanPosture = posedAt(lean, hips.hike);
    const root: IAutoMovieVector3 = rootFor(target, hips.point);
    const legged: IAutoMovieMotionHumanPosture = {
      ...target,
      root,
      limbs: { leftLeg: left(knees.left), rightLeg: right(knees.right) },
      joints: {
        ...posture.joints,
        ...target.joints,
        leftToes: [tucks.left.foot.toes, 0, 0],
        rightToes: [tucks.right.foot.toes, 0, 0],
      },
    };
    if (!palms) return legged;
    return laid(legged, { left: at.leftHand, right: at.rightHand });
  };
}

/* A tucked foot travels with its knee and keeps its contact geometry. */
function prepareLeg(
  tuck: ICrawlTuckedFoot,
  place: ReturnType<ReturnType<typeof prepareHumanFootAt>>,
  contact: IAutoMovieVector3,
): (knee: IAutoMovieVector3) => IAutoMovieHumanLimbGoal {
  return (knee: IAutoMovieVector3): IAutoMovieHumanLimbGoal => {
    const placement: IAutoMovieMotionHumanFoot.IPlacement =
      place(AutoMovieEngineVector3.add(knee, tuck.offset));
    return {
      point: placement.ankle,
      rotation: placement.rotation,
      bend: knee,
      contact: { ...contact },
    };
  };
}
