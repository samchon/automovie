import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { BalanceRecoveryInstant } from "./BalanceRecoveryInstant";

/** Keep the entered stance on the live clock under the captured step. */
export const BALANCE_RECOVERY: ReturnType<typeof AutoMovieMotionCompiler.human<BalanceRecoveryInstant>> =
  prepareBuiltinMotion<BalanceRecoveryInstant>(() =>
    AutoMovieMotionCompiler.human<BalanceRecoveryInstant>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "prepared", index: 0 }],
      policy: { decisive: "disturbed" },
    }),
  );
