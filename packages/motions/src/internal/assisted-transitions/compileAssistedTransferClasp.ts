import { compileHumanComposition } from "../motion-compiler/composition/compileHumanComposition";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { TransferInstant } from "./prepare-assisted-transfer-role/TransferInstant";

/**
 * The destination seat binds once the support succeeds. The arm reaches the clasp, and
 * its palm grips the partner's only once the reach succeeds.
 */
export const compileAssistedTransferClasp: ReturnType<
  typeof compileHumanComposition<Exclude<TransferInstant, "start" | "end">>
> = prepareBuiltinMotion<Exclude<TransferInstant, "start" | "end">>(() =>
  compileHumanComposition<Exclude<TransferInstant, "start" | "end">>(
    {
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "input", operation: "hang", index: 0 },
      parts: [
        { type: "input", operation: "reachArm", index: 1 },
        { type: "input", operation: "contact", index: 2, requires: [1] },
      ],
      policy: { yields: ["head"] },
    },
    { bindSupportedEnds: true },
  ),
);
