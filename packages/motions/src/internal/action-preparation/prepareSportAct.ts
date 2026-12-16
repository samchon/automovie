import { compileMotionPhase } from "../motion-compiler/composition/compileMotionPhase";
import { prepareActionSummary } from "./prepareActionSummary";

/** Time a sport stroke's playable base as one fixed `act` phase. */
export const prepareSportAct: ReturnType<typeof compileMotionPhase> =
  compileMotionPhase("act", prepareActionSummary);
