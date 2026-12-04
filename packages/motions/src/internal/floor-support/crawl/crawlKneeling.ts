import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootAt } from "../../../posture/internal/prepareHumanFootAt";
import { prepareHumanFramePoint } from "../../../posture/internal/prepareHumanFramePoint";
import { crawlFeet } from "./crawlFeet";
import { crawlFrame } from "./crawlFrame";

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
  prepared: crawlKneeling.IPrepared,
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
  }: crawlKneeling.IPrepared = prepared;
  const over: ReturnType<typeof crawlFrame.prepareOver> =
    crawlFrame.prepareOver(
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
    const hips: ReturnType<ReturnType<typeof crawlFrame.prepareOver>> = over(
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
  tuck: crawlFeet.ITuck,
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

/*
 * The `kneeling` of `crawl.plan`, built from what that plan prepared.
 */
export namespace crawlKneeling {
  /*
   * What `crawl.plan` prepared for its `kneeling`.
   */
  export interface IPrepared {
    /*
     * The `m` `crawl.plan` prepared.
     */
    m: IAutoMovieMotionHumanBody["measure"];

    /*
     * The `frame` `crawl.plan` prepared.
     */
    frame: ReturnType<typeof crawlFeet.planted>["frame"];

    /*
     * The `forward` `crawl.plan` prepared.
     */
    forward: IAutoMovieVector3;

    /*
     * The `nominal` `crawl.plan` prepared.
     */
    nominal: Record<IAutoMovieMotionHumanCrawl.Limb, IAutoMovieVector3>;

    /*
     * The `separation` `crawl.plan` prepared.
     */
    separation: number;

    /*
     * The `pitch` `crawl.plan` prepared.
     */
    pitch: number;

    /*
     * The `posed` `crawl.plan` prepared.
     */
    posed: (
      degrees: number,
    ) => (ratio: number, hike?: number) => IAutoMovieMotionHumanPosture;

    /*
     * The `rootFor` `crawl.plan` prepared.
     */
    rootFor: (
      tilted: IAutoMovieMotionHumanPosture,
      hips: IAutoMovieVector3,
    ) => IAutoMovieVector3;

    /*
     * The `tucks` `crawl.plan` prepared.
     */
    tucks: ReturnType<typeof crawlFeet.planted>["tucks"];

    /*
     * The `placements` `crawl.plan` prepared.
     */
    placements: Record<
      AutoMovieHumanSide,
      ReturnType<ReturnType<typeof prepareHumanFootAt>>
    >;

    /*
     * The `footContacts` `crawl.plan` prepared.
     */
    footContacts: Record<AutoMovieHumanSide, IAutoMovieVector3>;

    /*
     * The `laid` `crawl.plan` prepared.
     */
    laid: ReturnType<typeof crawlFrame.prepareLaid>;
  }
}
