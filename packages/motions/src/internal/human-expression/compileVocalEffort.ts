import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPart,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { IHumanVocalEffort } from "./IHumanVocalEffort";
import { RECOVERY_CUTS } from "./RECOVERY_CUTS";
import { VOCAL_RECOVERY } from "./VOCAL_RECOVERY";

/** Share the fixed lead, voiced interval and recovery while leaving each occurrence's posture and draws live. */
export function compileVocalEffort(
  family: AutoMovieMotionHumanExpression.VocalKind | "laugh",
  row: IHumanVocalEffort,
  strokes: readonly IAutoMovieMotionHumanPart<"start" | "prepare" | "voice" | "recover" | "end">[] = [],
): (
  context: IAutoMovieMotionHumanActionContext,
  hold?: number,
) => ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  type Phase = "prepare" | "voice" | "recover";
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<Phase>> =
    prepareBuiltinMotion<Phase>(() =>
      AutoMovieMotionCompiler.human<Phase>({
        type: "human",
        timing: {
          type: "sequence",
          props: {
            phases: [
              { name: "prepare", length: row.rise, fixed: true, event: false },
              { name: "voice", length: row.hold, fixed: true },
              { name: "recover", length: VOCAL_RECOVERY, fixed: true },
            ],
          },
        },
        base: { type: "entered", props: {} },
        parts: [
          {
            type: "add",
            props: {
              start: "start",
              end: "end",
              rise: row.rise,
              fall: VOCAL_RECOVERY,
              angles: row.angles,
            },
          },
          ...strokes,
        ],
        policy: { family, decisive: "voice" },
      }),
    );
  return (
    context: IAutoMovieMotionHumanActionContext,
    hold?: number,
  ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> =>
    prepare(context, {
      interrupts: RECOVERY_CUTS,
      ...(hold === undefined || hold === null ? {} : { lengths: { voice: hold } }),
    });
}
