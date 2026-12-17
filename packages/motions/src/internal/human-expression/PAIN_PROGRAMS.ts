import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { compilePainClutch } from "./compilePainClutch";
import { PAIN } from "./pain-clutch/PAIN";

export const PAIN_PROGRAMS: Readonly<Record<AutoMovieMotionHumanExpression.PainSite, ReturnType<typeof compilePainClutch>>> = {
  head: compilePainClutch(PAIN.head, "gripOn"),
  chest: compilePainClutch(PAIN.chest, "gripOn"),
  neck: compilePainClutch(PAIN.neck, "gripOn"),
  back: compilePainClutch(PAIN.back, "handBack"),
};
