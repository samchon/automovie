import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { performLayered } from "../layered-action/performLayered";

/** Push a held ball to the floor and take its rebound, count times. */
export function playDribble(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IDribble>,
): ReturnType<typeof performLayered> {
  const {
    ball,
    count,
    period,
    contact,
    palm,
    stroke,
  }: IAutoMovieMotionHumanBallSport.IDribble = context.params;
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    context.params.hand,
  );
  const pushes: readonly number[] = Array.from(
    { length: count },
    (_, i) => i + 1,
  );
  /** The instant the hand has the ball again after a push. */
  function caught(i: number): string {
    return i === count ? "held" : `push${i + 1}`;
  }
  /** The palm down on the ball, ridden as far as it has gone. */
  function ride(lowered: number): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "hand", side, surface: "palm" },
      target: {
        type: "offset",
        of: {
          type: "proportional",
          of: { type: "root" },
          x: { metres: palm.x },
          y: { shares: { hipHeight: 1 }, metres: palm.y - lowered },
          z: { metres: palm.z },
        },
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 1, w: 0 },
        },
      },
      align: "frame",
      track: "live",
    };
  }
  return performLayered<string>(context, {
    overlay: context.carrier !== undefined,
    decisive: "release1",
    interrupts: DRIBBLE_CUTS,
    timing: {
      phases: [
        { name: "gather", length: period - contact, fixed: true, event: false },
        ...pushes.flatMap((i) => [
          { name: `push${i}`, length: contact, fixed: true },
          { name: `release${i}`, length: period - contact, fixed: true },
        ]),
        { name: "held", length: contact, fixed: true },
      ],
    },
    limbs: [
      AutoMovieMotionHumanReach.arm({
        side,
        stages: [
          ...pushes.flatMap((i) => [
            { type: "goal" as const, goal: ride(0), start: `push${i}` },
            { type: "goal" as const, goal: ride(stroke), start: `release${i}` },
          ]),
          { type: "goal", goal: ride(0), start: "held" },
        ],
      }),
    ],
    effects: [
      AutoMovieMotionHumanHand.shape({ side, shape: "flat", start: "start" }),
      ...pushes.map((i) =>
        AutoMovieMotionHumanCustody.prepareLaunch({
          prop: ball,
          sides: [side],
          ...(i === 1 ? {} : { start: `push${i}` }),
          time: `release${i}`,
          aim: { type: "rebound", time: caught(i) },
        }),
      ),
    ],
  });
}

const DRIBBLE_CUTS: IAutoMovieMotionHumanBinding["interrupts"] =
  defineHumanCuts({
    rows: (
      ["stand", "walk", "run", "ballSport", "chestPass", "dribble"] as const
    ).map((target) => ({
      target,
      window: { start: "held", end: 1 },
      blend: "smooth",
    })),
  });
