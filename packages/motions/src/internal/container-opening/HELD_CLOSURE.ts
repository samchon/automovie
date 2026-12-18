import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HeldClosurePhase } from "./HeldClosurePhase";

/** Turn and lift a held closure off the vessel the other hand keeps still. */
export const HELD_CLOSURE: ReturnType<typeof AutoMovieMotionCompiler.human<HeldClosurePhase>> =
  prepareBuiltinMotion<HeldClosurePhase>(() =>
    AutoMovieMotionCompiler.human<HeldClosurePhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "turn",
              length: { type: "parameter", name: "turnSeconds" },
              fixed: true,
              event: false,
            },
            {
              name: "loosened",
              length: { type: "parameter", name: "liftSeconds" },
              fixed: true,
            },
            { name: "opened", length: 0, fixed: true },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyCarry", index: 0 },
        { type: "input", operation: "custodyMove", index: 1 },
      ],
      policy: { decisive: "opened" },
    }),
  );
