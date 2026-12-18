import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { PageTurnPhase } from "./PageTurnPhase";
import { recoveredCuts } from "./recoveredCuts";

/** A pinched page turns on its hinge and is let go, on the entered stance. */
export const PAGE_TURN: ReturnType<typeof AutoMovieMotionCompiler.human<PageTurnPhase>> =
  prepareBuiltinMotion<PageTurnPhase>(() =>
    AutoMovieMotionCompiler.human<PageTurnPhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "approach",
              length: { type: "parameter", name: "approach" },
              fixed: true,
              event: false,
            },
            {
              name: "pageHeld",
              length: { type: "parameter", name: "turn" },
              fixed: true,
            },
            {
              name: "pageTurned",
              length: { type: "parameter", name: "recover" },
              fixed: true,
            },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "gripDrive", index: 0 }],
      policy: {
        family: "turnPage",
        decisive: "pageTurned",
        interrupts: recoveredCuts("pageTurned"),
      },
    }),
  );
