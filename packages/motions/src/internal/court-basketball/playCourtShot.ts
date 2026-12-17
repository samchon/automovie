import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanCustodyAimAngle,
  IAutoMovieMotionHumanCustodyAimAt,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { performLayered } from "../layered-action/performLayered";
import { floorPoint } from "../locomotion/floorPoint";
import { SIDES } from "../reference-frames/SIDES";
import { BASKETBALL_ACTION_CUTS } from "./BASKETBALL_ACTION_CUTS";
import { ballHand, openHand } from "./courtHand";
import { courtJump, type ICourtJump } from "./courtJump";
import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

/** The keys of one hand's path, for either side. */
type IShotKeys = Readonly<
  Record<
    "gather" | "lift" | "release" | "follow",
    Readonly<Record<AutoMovieHumanSide, IBasketballGoalSpec>>
  >
>;

/** One shot released in the air. */
export interface ICourtShot {
  /** The held ball. */
  ball: string;

  /** Where its centre is aimed, world metres. */
  at: IAutoMovieVector3;

  /** The shooting hand; the one that holds the ball, or the dominant of two. */
  hand: AutoMovieHumanSide | undefined;

  /** How the ball flies to `at`. */
  aim:
    | Pick<IAutoMovieMotionHumanCustodyAimAt, "type" | "duration">
    | Pick<IAutoMovieMotionHumanCustodyAimAngle, "type" | "elevation">;

  /** The jump it is released in. */
  jump: Omit<ICourtJump, "landed">;

  /** Seconds of the push. */
  push: number;

  /** The shares of the push before and after the ball is gathered. */
  ground: readonly [number, number];

  /** The shares of the flight to the release, the follow-through and its end. */
  air: readonly [number, number, number];

  /** Seconds of the landing; the action ends in the air at 0. */
  recover: number;

  /** The keys of the shooting hand and the other one. */
  keys: Readonly<Record<"shoot" | "guide", IShotKeys>>;

  /** The action's family. */
  family: NonNullable<IAutoMovieMotionHumanBinding["family"]>;

  /** The pace of the push and the landing. */
  manner: IAutoMovieMotionManner | undefined;
}

/** Jump, lift the held ball, release it toward its target and land. */
export function playCourtShot(
  context: IAutoMovieMotionHumanActionContext,
  shot: ICourtShot,
): ReturnType<typeof performLayered> {
  const { ball, keys, push, ground, air, recover, manner }: ICourtShot = shot;
  const landed: boolean = recover > 0;
  const { operations, airtime } = courtJump({ ...shot.jump, landed });
  const carrying: readonly AutoMovieHumanSide[] = SIDES.filter(
    (side) => context.entry.holds[side] === ball,
  );
  const shooting: AutoMovieHumanSide =
    shot.hand ??
    (carrying.length === 1
      ? carrying[0]!
      : AutoMovieMotionHumanDominance.hand(context));
  const target: ReturnType<typeof floorPoint> = floorPoint(shot.at);

  /** Both hands on the ball share the shooting hand's place for its centre. */
  function carried(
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

  return performLayered<
    | "start"
    | "load"
    | "gather"
    | "flight"
    | "release"
    | "follow"
    | "touchdown"
    | "end"
  >(context, {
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
    limbs: [
      AutoMovieMotionHumanLook.at<"start" | "end">({
        target,
        recruit: "head",
        track: "frozen",
        start: "start",
        end: "end",
      }),
      ...SIDES.map((side) => {
        const own: IShotKeys = side === shooting ? keys.shoot : keys.guide;
        const held: boolean = carrying.includes(side);
        return AutoMovieMotionHumanReach.arm({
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
                ? carried(side, key)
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
      }),
    ],
    effects: [
      ...SIDES.map((side) =>
        AutoMovieMotionHumanHand.shape<"start" | "release">({
          side,
          shape: "flat",
          start: carrying.includes(side) ? "release" : "start",
        }),
      ),
      AutoMovieMotionHumanCustody.prepareLaunch({
        prop: ball,
        sides: carrying,
        time: "release",
        aim: { ...shot.aim, target, tolerance: 0 },
      }),
    ],
  });
}
