import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { compilePainClutch } from "./compilePainClutch";
import { PAIN } from "./pain-clutch/PAIN";

export const PAIN_PROGRAMS: Readonly<Record<AutoMovieMotionHumanExpression.PainSite, ReturnType<typeof compilePainClutch>>> = {
  head: compilePainClutch(PAIN.head),
  chest: compilePainClutch(PAIN.chest),
  neck: compilePainClutch(PAIN.neck),
  back: compilePainClutch(PAIN.back),
};
