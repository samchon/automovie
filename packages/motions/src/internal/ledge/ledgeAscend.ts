import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { AutoMovieMotionHumanLedge } from "../../templates/locomotion/climbing/AutoMovieMotionHumanLedge";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { GRIP } from "./GRIP";
import { OTHER_SIDE } from "./OTHER_SIDE";

type Phase = "pull" | "pressed" | "leadFootDown" | "bothFeetDown" | "handsFree";

/** Presses over the rim, plants both feet on top and frees the hands. */
export function ledgeAscend(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLedge.IAscent>,
  family: "mantle" | "climbUp",
  ends: "crouched" | "standing",
): ReturnType<typeof prepare> {
  const {
    grips, feet, lead, pressPose, stepPose, transferPose, finishPose,
  }: AutoMovieMotionHumanLedge.IAscent = context.params;
  const trailing: AutoMovieHumanSide = OTHER_SIDE[lead];
  return prepare(context, {
    operands: [
      {
        type: "support",
        props: {
          contacts: [
            { effector: GRIP.left, target: grips.left, kind: "grip", end: "handsFree" },
            { effector: GRIP.right, target: grips.right, kind: "grip", end: "handsFree" },
            { effector: { type: "foot", side: lead }, target: feet[lead], start: "leadFootDown" },
            {
              effector: { type: "foot", side: trailing },
              target: feet[trailing],
              start: "bothFeetDown",
            },
          ],
          keys: [
            { time: "pressed", posture: pressPose },
            { time: "leadFootDown", posture: stepPose },
            { time: "bothFeetDown", posture: transferPose },
            { time: "handsFree", posture: transferPose },
            { time: "end", posture: finishPose, stop: true },
          ],
          balance: "free",
          ends,
        },
      },
    ],
    family,
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<Phase>> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<Phase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            { name: "pull", length: { type: "parameter", name: "pull" }, fixed: true, event: false },
            { name: "pressed", length: { type: "parameter", name: "step" }, fixed: true },
            { name: "leadFootDown", length: { type: "parameter", name: "follow" }, fixed: true },
            { name: "bothFeetDown", length: { type: "parameter", name: "transfer" }, fixed: true },
            { name: "handsFree", length: { type: "parameter", name: "settle" }, fixed: true },
          ],
        },
      },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      policy: { decisive: "bothFeetDown" },
    }));
