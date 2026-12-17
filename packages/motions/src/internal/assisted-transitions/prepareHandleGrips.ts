import { compilePairedGrips } from "../part-composition/compilePairedGrips";
import type { HandlesInstant } from "./HandlesInstant";

/** Keep both grip attempts in the carrier's own context. */
export const prepareHandleGrips: ReturnType<typeof compilePairedGrips<HandlesInstant>> =
  compilePairedGrips<HandlesInstant>("overlay");
