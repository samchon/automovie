import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { actWithHand } from "../guard-pose/actWithHand";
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
  const hand = context.params.hand ?? ({ type: "dominant", limb: "hand" } as const);
  const pushes: readonly number[] = Array.from(
    { length: count },
    (_, i) => i + 1,
  );
  /** The instant the hand has the ball again after a push. */
  function caught(i: number): string {
    return i === count ? "held" : `push${i + 1}`;
  }
  /** The palm down on the ball, ridden as far as it has gone. */
  function ride(
    side: AutoMovieHumanSide,
    lowered: number,
  ): IAutoMovieMotionHumanEffectorGoal {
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
        { name: "gather", length: { type: "split", of: period, lead: contact, take: "rest" }, fixed: true, event: false },
        ...pushes.flatMap((i): IAutoMovieMotionHumanPhases.IPhase<string>[] => [
          { name: `push${i}`, length: { type: "split", of: period, lead: contact, take: "lead" }, fixed: true },
          { name: `release${i}`, length: { type: "split", of: period, lead: contact, take: "rest" }, fixed: true },
        ]),
        { name: "held", length: contact, fixed: true },
      ],
    },
    limbs: [
      actWithHand<string>(hand, (side) =>
        AutoMovieMotionHumanReach.arm({
          side,
          stages: [
            ...pushes.flatMap((i) => [
              { type: "goal" as const, goal: ride(side, 0), start: `push${i}` },
              {
                type: "goal" as const,
                goal: ride(side, stroke),
                start: `release${i}`,
              },
            ]),
            { type: "goal", goal: ride(side, 0), start: "held" },
          ],
        }),
      ),
    ],
    effects: [
      actWithHand<string>(hand, (side) =>
        AutoMovieMotionHumanHand.shape({ side, shape: "flat", start: "start" }),
      ),
      ...pushes.map((i) =>
        actWithHand<string>(hand, (side) =>
          AutoMovieMotionHumanCustody.prepareLaunch({
            prop: ball,
            sides: [side],
            ...(i === 1 ? {} : { start: `push${i}` }),
            time: `release${i}`,
            aim: { type: "rebound", time: caught(i) },
          }),
        ),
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
