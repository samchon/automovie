import { createHumanMotionAbort, type HumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";
import type { IHumanMotionAbortProps } from "../../../human-refusal-diagnostics/IHumanMotionAbortProps";

/** Throw a hand voice refusal. */
export function refuse(props: IHumanMotionAbortProps): never {
  throw createHumanMotionAbort(props);
}
