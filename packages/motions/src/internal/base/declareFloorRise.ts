import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartSided,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { GET_UP_POSES } from "../floor-support/recovery/GET_UP_POSES";
import { getUpHalfKneelingPose } from "../floor-support/recovery/getUpHalfKneelingPose";
import { PUSH } from "../floor-support/recovery/motion-human-get-up/PUSH";
import { FLOOR_RISE_BEARINGS } from "./FLOOR_RISE_BEARINGS";
import type { FloorRiseBearing } from "./FloorRiseBearing";

/** The rule an unnamed lead takes: the performer's dominant foot. */
const DOMINANT_FOOT: IAutoMovieMotionHumanSideRule = { type: "dominant", limb: "foot" };

/**
 * Declare the supports and postures of a rise through the stances of its route.
 *
 * A part bears from the stance that first names it to the stance that drops it.
 * Without a named lead, each side is stated and the compiler leads with the
 * performer's dominant foot.
 */
export function declareFloorRise<Instant extends string>(
  props: Omit<IAutoMovieMotionHumanBase.IGetUp<Instant>, "phases">,
): IAutoMovieMotionHumanPartSupport<Instant> | IAutoMovieMotionHumanPartSided<Instant> {
  if (props.lead !== undefined) return declareFloorRiseSide(props, props.lead);
  return {
    type: "sided",
    by: DOMINANT_FOOT,
    left: declareFloorRiseSide(props, "left"),
    right: declareFloorRiseSide(props, "right"),
  };
}

function declareFloorRiseSide<Instant extends string>(
  props: Omit<IAutoMovieMotionHumanBase.IGetUp<Instant>, "phases">,
  lead: AutoMovieHumanSide,
): IAutoMovieMotionHumanPartSupport<Instant> {
  const { route }: typeof props = props;
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const effectors: Readonly<
    Record<FloorRiseBearing, IAutoMovieMotionHumanBase.ISupportEffector>
  > = {
    seat: { type: "pelvis" },
    front: { type: "chest" },
    leadFoot: { type: "foot", side: lead },
    trailFoot: { type: "foot", side: trail },
    leadToes: { type: "foot", side: lead, point: "toe" },
    trailToes: { type: "foot", side: trail, point: "toe" },
    leadHand: { type: "hand", side: lead },
    trailHand: { type: "hand", side: trail },
    leadKnee: { type: "knee", side: lead },
    trailKnee: { type: "knee", side: trail },
  };
  return {
    type: "support",
    props: {
      contacts: route.flatMap(
        (
          stage: IAutoMovieMotionHumanBase.IRiseStage<Instant>,
          index: number,
        ): IAutoMovieMotionHumanBase.ISupportContact<Instant>[] => {
          const before: IAutoMovieMotionHumanBase.IRiseStage<Instant> | undefined =
            route[index - 1];
          return FLOOR_RISE_BEARINGS[stage.stage]
            .filter(
              (part: FloorRiseBearing): boolean =>
                before === undefined ||
                !FLOOR_RISE_BEARINGS[before.stage].includes(part),
            )
            .map(
              (
                part: FloorRiseBearing,
              ): IAutoMovieMotionHumanBase.ISupportContact<Instant> => ({
                effector: effectors[part],
                start: stage.time,
                end: route.find(
                  (
                    later: IAutoMovieMotionHumanBase.IRiseStage<Instant>,
                    i: number,
                  ): boolean =>
                    i > index && !FLOOR_RISE_BEARINGS[later.stage].includes(part),
                )?.time,
              }),
            );
        },
      ),
      keys: route.map(
        ({
          stage,
          time,
        }: IAutoMovieMotionHumanBase.IRiseStage<Instant>): IAutoMovieMotionHumanBase.ISupportKey<Instant> => ({
          time,
          posture: {
            ...(stage === "palmsDown"
              ? PUSH
              : stage === "halfKneel"
                ? getUpHalfKneelingPose(lead)
                : GET_UP_POSES[stage]),
            yaw: 0,
            lift: 0,
          },
        }),
      ),
      ends: "standing",
    },
  };
}
