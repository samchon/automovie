import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

type Phase = "traverse" | "settle";

/** Takes the named holds hand over hand and keeps the last one. */
export function apparatusRopeTraverse(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IRopeTraverse>,
): ReturnType<typeof prepare> {
  const { holds, body, seconds, hold }: AutoMovieMotionHumanApparatus.IRopeTraverse =
    context.params;
  return prepare(context, {
    timing: {
      phases: [
        { name: "traverse", length: seconds, fixed: true, event: false },
        { name: "settle", length: hold ?? 0, fixed: true },
      ],
    },
    operands: [
      AutoMovieMotionHumanBase.climb({
        route: { type: "hands", holds, body },
        start: "start",
        end: "settle",
      }),
    ],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<Phase>> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<Phase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "climb", index: 0 },
      parts: [],
      policy: {
        family: "ropeTraverse",
        decisive: "settle",
        interrupts: defineHumanCuts({
          rows: [
            {
              target: "ropeTraverse",
              window: { start: "settle", end: 1 },
              keep: ["grip"],
            },
          ],
        }),
      },
    }));
