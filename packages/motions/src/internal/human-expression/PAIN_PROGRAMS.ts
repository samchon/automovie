import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { PAIN } from "./pain-clutch/PAIN";
import { compilePainClutch } from "./compilePainClutch";

export const PAIN_PROGRAMS: Readonly<Record<AutoMovieMotionHumanExpression.PainSite, ReturnType<typeof compilePainClutch>>> = {
  head: compilePainClutch(PAIN.head, "gripOn"),
  chest: compilePainClutch(PAIN.chest, "gripOn"),
  neck: compilePainClutch(PAIN.neck, "gripOn"),
  back: compilePainClutch(PAIN.back, "handBack"),
};
