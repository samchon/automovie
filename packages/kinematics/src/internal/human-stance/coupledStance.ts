import type { IAutoMovieMotionHumanPartSupport as Support } from "@automovie/interface";

/** A knee, palm or seat can constrain the pelvis and limbs together. */
export function coupledStance(props: Support<string>["props"]): boolean {
  if (!props.flights?.length && props.contacts?.some(({ kind, target }) => kind === "pivot" ||
      (target && "type" in target && target.type === "seat" && target.contacts?.length))) return true;
  if (
    !props.flights?.length &&
    props.keys?.some((key) => key.angles?.length || key.centre)
  )
    return true;
  if ((props.selfContacts?.length ||
    props.contacts?.some((c) => c.effector.type === "knee")) &&
      props.balance !== "free" && props.keys?.length && !props.flights?.length)
    return true;
  if (props.contacts && props.balance !== "free" && props.keys?.length &&
      !props.flights?.length &&
      props.contacts.every((c) => c.effector.type === "hand" || c.effector.type === "foot") &&
      props.contacts.some((c) => c.effector.type === "hand") && props.contacts.some((
        c,
      ) => c.effector.type === "foot"))
    return true;
  return "minimumJerk" in props && props.minimumJerk === true && props.contacts !== undefined && props.contacts.some((
    { effector },
  ) =>
    effector.type === "knee" || effector.type === "pelvis" || effector.type === "hand");
}
