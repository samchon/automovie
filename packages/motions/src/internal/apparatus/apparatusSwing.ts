import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Swings beneath fixed grips and keeps them. */
export function apparatusSwing(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.ISwing>,
): ReturnType<typeof prepare> {
  const { grips, amplitude }: AutoMovieMotionHumanApparatus.ISwing = context.params;
  return prepare(context, {
    operands: [
      AutoMovieMotionHumanBase.swing({
        start: "start",
        end: "end",
        amplitude,
        holds: grips.map(({ side, target }) => ({
          effector: { type: "hand", side },
          target,
          kind: "grip",
        })),
      }),
    ],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"swing">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"swing">({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            { name: "swing", length: { type: "parameter", name: "seconds" }, fixed: true, event: false },
          ],
        },
      },
      base: { type: "input", operation: "swing", index: 0 },
      parts: [],
      policy: {
        interrupts: {
          any: [
            {
              window: { start: 1, end: 1 },
              kind: "inertialize",
              entry: 0,
              keep: ["grip"],
            },
          ],
        },
      },
    }));
