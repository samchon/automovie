import type { IAutoMovieMotionHumanPartSupport as Support } from "@automovie/interface";

/** A knee, palm or seat can constrain the pelvis and limbs together. */
export function coupledStance(props: Support<string>["props"]): boolean {
  return "minimumJerk" in props && props.minimumJerk === true && props.contacts !== undefined && props.contacts.some(({ effector }) =>
    effector.type === "knee" || effector.type === "pelvis" || effector.type === "hand");
}
