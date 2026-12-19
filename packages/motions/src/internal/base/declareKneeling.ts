import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPartSided,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { LIE_DOWN_POSES } from "../floor-support/recovery/LIE_DOWN_POSES";
import { getUpHalfKneelingPose } from "../floor-support/recovery/getUpHalfKneelingPose";
import { STOOD_POSTURE } from "./STOOD_POSTURE";

/**
 * Declare the supports and postures of a body that kneels, and of its rise.
 *
 * Pollard, Porter and Redfern (2011, J Appl Biomech 27:233) give the kneeling
 * postures. On the heels, the knees flex 145 degrees (Acker et al. 2011). A palm
 * rests just above the raised knee, or half a hand below the hip on a kneeling
 * thigh. Without a named lead, each side is stated and the compiler kneels
 * first on the performer's dominant side.
 */
export function declareKneeling<Instant extends string>(
  props: Omit<IAutoMovieMotionHumanBase.IKneelDown<Instant>, "phases">,
): IAutoMovieMotionHumanPartSupport<Instant> | IAutoMovieMotionHumanPartSided<Instant> {
  if (props.lead !== undefined) return declareKneelingSide(props, props.lead);
  return {
    type: "sided",
    by: DOMINANT_FOOT,
    left: declareKneelingSide(props, "left"),
    right: declareKneelingSide(props, "right"),
  };
}

/** The rule an unnamed lead takes: the performer's dominant foot. */
const DOMINANT_FOOT: IAutoMovieMotionHumanSideRule = { type: "dominant", limb: "foot" };

function declareKneelingSide<Instant extends string>(
  props: Omit<IAutoMovieMotionHumanBase.IKneelDown<Instant>, "phases">,
  first: AutoMovieHumanSide,
): IAutoMovieMotionHumanPartSupport<Instant> {
  const { knees, times, palm }: typeof props = props;
  const other: AutoMovieHumanSide = first === "left" ? "right" : "left";
  const back: typeof times.back = times.back;
  const both: boolean = knees !== "one";
  const kneeling: IAutoMovieMotionHumanExerciseKey.IKey = {
    ...(both ? LIE_DOWN_POSES.kneel : getUpHalfKneelingPose(other)),
    yaw: 0,
    lift: 0,
  };
  return {
    type: "support",
    props: {
      contacts: [
        { effector: { type: "foot", side: first }, end: times.start },
        {
          effector: { type: "foot", side: first, point: "toe" },
          start: times.stepped,
          end: back?.step,
        },
        {
          effector: { type: "knee", side: first },
          target: props.on,
          start: times.contact,
          end: back?.start,
        },
        {
          effector: { type: "foot", side: other },
          end: both ? times.contact : undefined,
        },
        ...(both
          ? [
              {
                effector: { type: "foot", side: other, point: "toe" } as const,
                start: times.second,
                end: back?.second,
              },
              {
                effector: { type: "knee", side: other } as const,
                start: times.second,
                end: back?.second,
              },
            ]
          : []),
        ...(back === undefined
          ? []
          : [
              {
                effector: { type: "foot", side: first } as const,
                start: back.end,
              },
              ...(both
                ? [
                    {
                      effector: { type: "foot", side: other } as const,
                      start: back.start,
                    },
                  ]
                : []),
            ]),
        ...(palm === undefined
          ? []
          : [
              {
                effector: { type: "hand", side: palm.side } as const,
                target: {
                  type: "site",
                  entity: palm.prop,
                  site: palm.site,
                } as const,
                start: palm.arrival,
              },
            ]),
      ],
      selfContacts:
        props.hands === undefined
          ? undefined
          : (both ? (["left", "right"] as const) : [other]).map(
              (side: AutoMovieHumanSide) => ({
                effector: { type: "hand" as const, side },
                on: both
                  ? ({
                      type: "proportional",
                      of: { type: "link", link: `${side}UpperLeg` },
                      y: { shares: { hand: -0.5 } },
                      z: { shares: { thighRadius: 1 } },
                      pitch: 90,
                    } as const)
                  : ({ type: "place", name: "aboveKnee", side } as const),
                start: times.settled,
                end: back === undefined ? times.settled : (back.second ?? back.start),
              }),
            ),
      keys: [
        {
          time: times.settled,
          posture:
            knees === "sitBack"
              ? {
                  ...kneeling,
                  joints: {
                    leftLowerLeg: [145, 0, 0],
                    rightLowerLeg: [145, 0, 0],
                  },
                }
              : kneeling,
        },
        ...(back === undefined
          ? []
          : [{ time: back.end, posture: STOOD_POSTURE }]),
      ],
      ends: back === undefined ? "kneeling" : "standing",
    },
  };
}
