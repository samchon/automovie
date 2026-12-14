import type {
  AutoMovieBodyRegion,
  AutoMovieGestureKind,
} from "@automovie/interface";

/*
 * Per-kind gesture defaults, matching what gestureMotion actually
 * authors: `nod`/`shake` drive only head joints, and the whole-body kinds
 * (trunk+legs, or the jump's ballistic root) span regions, so the generic
 * `upperBody` verb default would silently strip their content in
 * `maskMotionToRegion`. Kinds absent here (the arm gestures: wave, celebrate,
 * throw, point, strike, whose spine/arm joints all live in `upperBody`) fall
 * through to the verb default.
 */
export const REGION_BY_GESTURE: Partial<
  Record<AutoMovieGestureKind, AutoMovieBodyRegion>
> = {
  nod: "head",
  shake: "head",
  bow: "fullBody",
  crouch: "fullBody",
  kick: "fullBody",
  stagger: "fullBody",
  jump: "fullBody",
  draw: "fullBody",
};
