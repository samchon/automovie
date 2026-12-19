import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/** A hand takes a door's handle and goes with it as the leaf swings. */
export const DOOR_HOLD: ReturnType<
  typeof AutoMovieMotionCompiler.human<"reach" | "held">
> = AutoMovieMotionCompiler.human<"reach" | "held">({
  type: "human",
  timing: { type: "input" },
  base: { type: "entered", props: {} },
  parts: [{ type: "input", operation: "gripOn", index: 0 }],
  policy: {
    decisive: "held",
    family: "openDoor",
    yields: ["head"],
    interrupts: defineHumanCuts({
      rows: [{ target: "walk", window: "anytime", blend: "deliberate" }],
    }),
  },
});
