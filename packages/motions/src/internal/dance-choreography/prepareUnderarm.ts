import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { UnderarmInstant } from "./UnderarmInstant";

/**
 * The pivot steps, the stroke bound over them, the carriage and the head
 * lead. A refused step publishes the entered support and the step with the
 * planned events. Otherwise the bound stroke owns the phase events. Each
 * occurrence binds its own cut after the retraction starts.
 */
export const prepareUnderarm: ReturnType<typeof AutoMovieMotionCompiler.human<Exclude<UnderarmInstant, "start" | "end">>> =
  prepareBuiltinMotion<Exclude<UnderarmInstant, "start" | "end">>(
    (): typeof prepareUnderarm =>
      AutoMovieMotionCompiler.human<Exclude<UnderarmInstant, "start" | "end">>({
        type: "human",
        timing: { type: "prepared", index: 0, events: "omit" },
        base: { type: "entered", props: {} },
        parts: [
          {
            type: "input",
            operation: "stepShuffle",
            index: 0,
            stopOnRefusal: true,
          },
          { type: "input", operation: "gestureBind", index: 1, over: [0, 1] },
          { type: "input", operation: "add", index: 2 },
          { type: "input", operation: "add", index: 3 },
        ],
        policy: {},
      }),
  );
