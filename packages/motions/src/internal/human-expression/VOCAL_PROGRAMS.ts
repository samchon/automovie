import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { VOCAL_EFFORTS } from "./VOCAL_EFFORTS";
import { compileVocalEffort } from "./compileVocalEffort";

/** The two vocal laws with an occurrence-specific dwell bound at invocation. */
export const VOCAL_PROGRAMS: Readonly<Record<
  AutoMovieMotionHumanExpression.VocalKind,
  ReturnType<typeof compileVocalEffort>
>> = {
  scream: compileVocalEffort("scream", VOCAL_EFFORTS.scream),
  shout: compileVocalEffort("shout", VOCAL_EFFORTS.shout),
};
