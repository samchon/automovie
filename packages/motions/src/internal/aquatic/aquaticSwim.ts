import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartSwim,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { SURFACE_SWIM_CUTS } from "./SURFACE_SWIM_CUTS";

/** Swims one surface stroke for as long as its whole cycles take. */
export function aquaticSwim(
  context: IAutoMovieMotionHumanActionContext,
  stroke: Omit<IAutoMovieMotionHumanPartSwim["props"], "start" | "end">,
  manner?: IAutoMovieMotionManner,
): ReturnType<typeof prepare> {
  const swim: IAutoMovieMotionHumanPartSwim<"start" | "end"> = {
    type: "swim",
    props: { ...stroke, start: "start", end: "end" },
  };
  return prepare(context, {
    timing: {
      phases: [
        { name: "surface", length: { type: "operation", operation: swim }, event: false },
      ],
      manner,
    },
    operands: [swim],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"surface">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"surface">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "swim", index: 0 },
      parts: [],
      policy: { family: "swim", interrupts: SURFACE_SWIM_CUTS },
    }));
