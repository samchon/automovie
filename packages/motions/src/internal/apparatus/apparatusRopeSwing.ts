import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartFlight,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

type Phase = "swing" | "release" | "land";

/** Swings from the rope's anchor, lets go, flies with the swing's velocity and lands. */
export function apparatusRopeSwing(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IRopeSwing>,
): ReturnType<typeof prepare> {
  const { anchor, landing, rope, release, seconds }: AutoMovieMotionHumanApparatus.IRopeSwing =
    context.params;
  const flight: IAutoMovieMotionHumanPartFlight<"release" | "land"> =
    AutoMovieMotionHumanFlight.arc({
      start: "release",
      end: "land",
      launch: { type: "carried" },
      land: landing,
      landing: "feet",
    });
  return prepare(context, {
    timing: {
      phases: [
        { name: "swing", length: release, fixed: true, event: false },
        { name: "release", length: { type: "operation", operation: flight } },
        { name: "land", length: { type: "at", time: seconds }, event: false },
      ],
      names: { end: "relax" },
    },
    operands: [
      AutoMovieMotionHumanBase.swing({
        pivot: anchor,
        holds: (["left", "right"] as const).map((side) => ({
          effector: { type: "hand", side },
          target: rope,
          kind: "grip",
        })),
        amplitude: "entered",
        start: "start",
        end: "release",
        release: true,
      }),
      flight,
      AutoMovieMotionHumanFlight.land<"land" | "end">({ time: "land", end: "end", feet: "both" }),
    ],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<Phase, "relax">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<Phase, "relax">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "swing", index: 0 },
      parts: [
        { type: "input", operation: "flight", index: 1, over: [0] },
        { type: "input", operation: "flightLand", index: 2, over: [0, 1] },
      ],
      policy: {
        family: "ropeSwing",
        decisive: "release",
        interrupts: defineHumanCuts({
          rows: [
            {
              target: "stand",
              window: "fromRelax",
              keep: ["stanceFoot"],
              blend: "smooth",
            },
          ],
        }),
      },
    }));
