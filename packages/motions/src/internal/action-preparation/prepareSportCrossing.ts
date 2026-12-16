import { compileMotionPhase } from "../motion-compiler/composition/compileMotionPhase";
import { prepareActionSummary } from "./prepareActionSummary";

/** Time a sport crossing's playable base as one fixed `crossing` phase. */
export const prepareSportCrossing: ReturnType<typeof compileMotionPhase> =
  compileMotionPhase("crossing", prepareActionSummary);
