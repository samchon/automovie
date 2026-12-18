import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanThighTrap,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { performLayered } from "../layered-action/performLayered";

/** Stand on one foot, take a falling ball's speed on the other thigh and step down. */
export function playThighTrap(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThighTrap>,
): ReturnType<typeof performLayered> {
  const {
    ball,
    side,
    share,
    gather,
    lift,
    receive,
    lower,
    settle,
  }: IAutoMovieMotionHumanThighTrap = context.params;
  return performLayered<
    "start" | "prepare" | "lift" | "raised" | "trap" | "feetDown" | "end"
  >(context, {
    family: "thighTrap",
    decisive: "trap",
    timing: {
      phases: [
        { name: "prepare", length: gather.seconds, fixed: true, event: false },
        { name: "lift", length: lift.seconds, fixed: true, event: false },
        { name: "raised", length: receive.seconds, fixed: true, event: false },
        { name: "trap", length: lower.seconds, fixed: true },
        { name: "feetDown", length: settle.seconds, fixed: true, event: false },
      ],
    },
    body: [
      AutoMovieMotionHumanBase.support({
        contacts: [
          AutoMovieMotionHumanFoot.entryContact(
            side === "left" ? "right" : "left",
          ),
          { ...AutoMovieMotionHumanFoot.entryContact(side), end: "lift" },
          { ...AutoMovieMotionHumanFoot.entryContact(side), start: "feetDown" },
        ],
        keys: [
          { time: "lift", posture: gather.posture },
          { time: "raised", posture: lift.posture },
          { time: "trap", posture: receive.posture },
          { time: "feetDown", posture: lower.posture },
          { time: "end", posture: settle.posture },
        ],
        balance: "static",
        ends: "standing",
      }),
    ],
    effects: [
      AutoMovieMotionHumanCustody.strike({
        prop: ball,
        effector: {
          type: "segment",
          link: `${side}UpperLeg`,
          share,
          face: "front",
        },
        time: "trap",
        aim: { type: "deflect", restitution: 0 },
        contact: "sphere",
      }),
    ],
  });
}
