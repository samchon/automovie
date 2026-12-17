import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { ArmWrestlePhase } from "./ArmWrestlePhase";

/** Place the role's plan at its reached support and publish it on the contest clock, decided at the pin. */
export const compileArmWrestleRole: ReturnType<typeof AutoMovieMotionCompiler.human<ArmWrestlePhase>> =
  prepareBuiltinMotion<ArmWrestlePhase>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<ArmWrestlePhase>> =>
      AutoMovieMotionCompiler.human<ArmWrestlePhase>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "input", operation: "actionPlan", index: 0 },
        parts: [],
        policy: {
          family: "armWrestle",
          decisive: "pin",
          interrupts: {
            any: [
              {
                window: { start: "relax", end: 1 },
                kind: "inertialize",
                entry: 0,
              },
            ],
          },
        },
      }),
  );
