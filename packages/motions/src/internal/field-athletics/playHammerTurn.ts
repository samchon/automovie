import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHammerTurn,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { performLayered } from "../layered-action/performLayered";
import { actWithHolder } from "../prop-custody/actWithHolder";
import { SIDES } from "../reference-frames/SIDES";

/** Turn on one foot from heel to ball while the other steps round, and release. */
export function playHammerTurn(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHammerTurn>,
): ReturnType<typeof performLayered> {
  const {
    pivot,
    windup,
    turns,
    release = false,
    implement,
    recovery,
  }: IAutoMovieMotionHumanHammerTurn = context.params;
  const finish: string = release ? "release" : `turn${turns.length}`;
  const course = turns.map((turn, i) => ({
    ...turn,
    heelDown: i === 0 ? "heel" : `turn${i}`,
    ballDown: `ball${i + 1}`,
    footDown: `plant${i + 1}`,
    turned: i === turns.length - 1 ? finish : `turn${i + 1}`,
    // The last supports bear through the recovery.
    left: i === turns.length - 1 ? "end" : `turn${i + 1}`,
  }));
  return performLayered<string>(context, {
    family: "hammerTurn",
    decisive: finish,
    timing: {
      phases: [
        { name: "windup", length: windup.seconds, fixed: true },
        ...course.flatMap((turn) => [
          { name: turn.heelDown, length: turn.heel.seconds, fixed: true },
          { name: turn.ballDown, length: turn.ball.seconds, fixed: true },
          { name: turn.footDown, length: turn.plant.seconds, fixed: true },
        ]),
        { name: finish, length: recovery.seconds, fixed: true },
      ],
    },
    body: [
      AutoMovieMotionHumanBase.support<string>({
        contacts: [
          ...SIDES.map((side) => ({
            ...AutoMovieMotionHumanFoot.entryContact(side),
            end: "heel",
          })),
          ...course.flatMap((turn) => [
            {
              effector: { type: "foot", side: pivot, point: "heel" } as const,
              target: turn.heel.target,
              kind: "pivot" as const,
              start: turn.heelDown,
              end: turn.ballDown,
            },
            {
              effector: { type: "foot", side: pivot, point: "ball" } as const,
              target: turn.ball.target,
              kind: "pivot" as const,
              start: turn.ballDown,
              end: turn.left,
            },
            {
              effector: {
                type: "foot",
                side: pivot === "left" ? "right" : "left",
                point: "sole",
              } as const,
              target: turn.plant.target,
              start: turn.footDown,
              end: turn.left,
            },
          ]),
        ],
        keys: [
          { time: "heel", posture: windup.posture },
          ...course.flatMap((turn) => [
            { time: turn.ballDown, posture: turn.heel.posture, stop: false },
            { time: turn.footDown, posture: turn.ball.posture, stop: false },
            { time: turn.turned, posture: turn.plant.posture, stop: false },
          ]),
          { time: "end", posture: recovery.posture },
        ],
        balance: "free",
        ends: "standing",
      }),
    ],
    ...(implement === undefined
      ? { limbs: mimeHandle(release) }
      : holdHammer(implement, release)),
  });
}

/** Close both empty hands, and open them at a release. */
function mimeHandle(
  release: boolean,
): readonly IAutoMovieMotionHumanOperand[] {
  return SIDES.flatMap((side) => [
    AutoMovieMotionHumanHand.shape<string>({
      side,
      shape: "fist",
      start: "start",
      ...(release ? { end: "release" } : {}),
    }),
    ...(release
      ? [
          AutoMovieMotionHumanHand.shape<string>({
            side,
            shape: "flat",
            start: "release",
          }),
        ]
      : []),
  ]);
}

/** Support the carried hammer with the other hand, and let it fly at a release. */
function holdHammer(
  implement: IAutoMovieMotionHumanHammerTurn.IImplement,
  release: boolean,
): Record<"limbs" | "effects", readonly IAutoMovieMotionHumanOperand[]> {
  const { prop, hand, support, freedom }: typeof implement = implement;
  return {
    limbs: [
      actWithHolder<string>(prop, hand, (lead) =>
        AutoMovieMotionHumanGrip.on<string>({
          side: AutoMovieMotionHumanDominance.other(lead),
          target: { type: "site", entity: prop, site: support },
          freedom,
          time: "heel",
          take: false,
          ...(release ? { release: "release" } : {}),
        })),
    ],
    effects: release
      ? [
          actWithHolder<string>(prop, hand, (lead) =>
            AutoMovieMotionHumanCustody.prepareLaunch<string>({
              prop,
              sides: [lead],
              time: "release",
              aim: { type: "inherit" },
            })),
        ]
      : [],
  };
}
