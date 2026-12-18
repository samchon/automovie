import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { AutoMovieMotionHumanLedge } from "../../templates/locomotion/climbing/AutoMovieMotionHumanLedge";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { GRIP } from "./GRIP";
import { LEDGE_SHIMMY_CUTS } from "./LEDGE_SHIMMY_CUTS";
import { OTHER_SIDE } from "./OTHER_SIDE";

type Phase = "shift" | "leadRelease" | "leadGrip" | "followRelease" | "arrived";

/** Moves one hand, then the other, while the hand left behind bears. */
export function ledgeShimmy(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLedge.IShimmy>,
): ReturnType<typeof prepare> {
  const { grips, next, lead }: AutoMovieMotionHumanLedge.IShimmy = context.params;
  const follow: AutoMovieHumanSide = OTHER_SIDE[lead];
  return prepare(context, {
    operands: [
      {
        type: "support",
        props: {
          contacts: [
            { effector: GRIP[lead], target: grips[lead], kind: "grip", end: "leadRelease" },
            { effector: GRIP[follow], target: grips[follow], kind: "grip", end: "followRelease" },
            { effector: GRIP[lead], target: next[lead], kind: "grip", start: "leadGrip" },
            { effector: GRIP[follow], target: next[follow], kind: "grip", start: "arrived" },
          ],
          balance: "free",
          ends: "hanging",
        },
      },
    ],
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
            { name: "shift", length: { type: "parameter", name: "shift" }, fixed: true, event: false },
            { name: "leadRelease", length: { type: "parameter", name: "leadReach" }, fixed: true },
            { name: "leadGrip", length: { type: "parameter", name: "transfer" }, fixed: true },
            { name: "followRelease", length: { type: "parameter", name: "followReach" }, fixed: true },
            { name: "arrived", length: { type: "parameter", name: "hold" }, fixed: true },
          ],
        },
      },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      policy: {
        family: "ledgeShimmy",
        decisive: "arrived",
        interrupts: LEDGE_SHIMMY_CUTS,
      },
    }));
