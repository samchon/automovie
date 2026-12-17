import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * The walk carries the pushed custody, layered over the admitted support.
 * Each occurrence binds whether the carrier is released.
 */
export const prepareCarrierPush: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "prepared", index: 0 },
        parts: [
          { type: "input", operation: "custodyPush", index: 0, over: [0] },
        ],
        policy: { decisive: "stop", family: "pushCarrier" },
      }),
  );
