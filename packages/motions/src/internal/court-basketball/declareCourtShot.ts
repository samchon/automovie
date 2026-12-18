import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { THEN_OPERAND } from "../layered-action/THEN_OPERAND";
import type { ILayeredAction } from "../layered-action/ILayeredAction";
import { floorPoint } from "../locomotion/floorPoint";
import { SIDES } from "../reference-frames/SIDES";
import { BASKETBALL_ACTION_CUTS } from "./BASKETBALL_ACTION_CUTS";
import { ballHand } from "./ballHand";
import { openHand } from "./openHand";
import { courtJump } from "./courtJump";
import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";
import type { Instant } from "./Instant";
import type { IShotKeys } from "./IShotKeys";
import type { ICourtShot } from "./ICourtShot";

/** Declare a shot: the jump, the lift of the held ball, its release and the landing. */
export function declareCourtShot(shot: ICourtShot): ILayeredAction<Instant> {
  const { ball, keys, push, ground, air, recover, manner }: ICourtShot = shot;
  const landed: boolean = recover > 0;
  const { operations, airtime } = courtJump({ ...shot.jump, landed });
  const target: ReturnType<typeof floorPoint> = floorPoint(shot.at);

  /**
   * State an operation for the shooting hand, which is the one named, the one
   * that holds the ball, or the dominant hand.
   */
  function byShooter(
    build: (shooting: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return shot.hand !== undefined
      ? build(shot.hand)
      : {
          type: "sided",
          by: {
            type: "holder",
            prop: ball,
            otherwise: { type: "dominant", limb: "hand" },
          },
          left: build("left"),
          right: build("right"),
        };
  }

  /** Both hands on the ball share the shooting hand's place for its centre. */
  function carried(
    shooting: AutoMovieHumanSide,
    side: AutoMovieHumanSide,
    key: "gather" | "lift" | "release",
  ): IAutoMovieMotionHumanEffectorGoal {
    const centre: IBasketballGoalSpec = keys.shoot[key][shooting];
    return ballHand(
      side,
      ball,
      side === shooting
        ? centre
        : { ...centre, x: -centre.x, palm: keys.guide[key][side].palm },
    );
  }

  return {
    family: shot.family,
    decisive: "release",
    ...(landed ? { interrupts: BASKETBALL_ACTION_CUTS } : {}),
    timing: {
      phases: [
        { name: "load", length: ground[0] * push, event: false },
        { name: "gather", length: ground[1] * push },
        { name: "flight", length: airtime(air[0]), fixed: true, event: false },
        { name: "release", length: airtime(air[1]), fixed: true },
        { name: "follow", length: airtime(air[2]), fixed: true },
        ...(landed
          ? [{ name: "touchdown" as const, length: recover, event: false }]
          : []),
      ],
      ...(landed ? {} : { names: { end: "touchdown" } }),
      ...(manner === undefined ? {} : { manner }),
    },
    body: operations,
    chained: true,
    limbs: [
      AutoMovieMotionHumanLook.at<"start" | "end">({
        target,
        recruit: "head",
        track: "frozen",
        start: "start",
        end: "end",
      }),
      ...SIDES.map((side) =>
        byShooter((shooting) => {
          const own: IShotKeys = side === shooting ? keys.shoot : keys.guide;
          function arm(held: boolean): IAutoMovieMotionHumanOperand<Instant> {
            return AutoMovieMotionHumanReach.arm<Instant>({
              side,
              recourse: [],
              stages: [
                ...(
                  [
                    ["gather", "gather"],
                    ["lift", "flight"],
                    ["release", "release"],
                  ] as const
                ).map(([key, start]) => ({
                  type: "goal" as const,
                  goal: held
                    ? carried(shooting, side, key)
                    : openHand(side, own[key][side], ball),
                  start,
                  ...(held ? { touch: true as const } : {}),
                })),
                {
                  type: "goal",
                  goal: openHand(side, own.follow[side], ball),
                  start: "follow",
                },
              ],
              ...(landed ? { back: "end" } : {}),
            });
          }
          return {
            type: "holdsProp",
            side,
            prop: ball,
            [THEN_OPERAND]: arm(true),
            otherwise: arm(false),
          };
        })),
    ],
    effects: [
      ...SIDES.map(
        (side): IAutoMovieMotionHumanOperand<Instant> => ({
          type: "holdsProp",
          side,
          prop: ball,
          [THEN_OPERAND]: AutoMovieMotionHumanHand.shape<Instant>({
            side,
            shape: "flat",
            start: "release",
          }),
          otherwise: AutoMovieMotionHumanHand.shape<Instant>({
            side,
            shape: "flat",
            start: "start",
          }),
        })),
      AutoMovieMotionHumanCustody.prepareLaunch<Instant>({
        prop: ball,
        sides: SIDES,
        holding: true,
        time: "release",
        aim: { ...shot.aim, target, tolerance: 0 },
      }),
    ],
  };
}
