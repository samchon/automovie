import type {
  IAutoMovieAffordance,
  IAutoMovieMotionSlot,
} from "@automovie/interface";

/*
 * The slot a contact kind offers, or null for a contact nobody occupies
 * (a surface, a ledge, an aperture, a hinge's axis).
 */
export function slotOf(
  affordance: IAutoMovieAffordance,
): IAutoMovieMotionSlot.ISlot | null {
  function slot(
    role: IAutoMovieMotionSlot.Role,
    capacity: number,
  ): IAutoMovieMotionSlot.ISlot {
    return {
      site: affordance.id,
      roles: [role],
      capacity,
      load: affordance.load ?? Infinity,
    };
  }
  switch (affordance.kind) {
    case "seat":
      return slot("seat", 1);
    case "wheel":
      return slot("grip", 2);
    case "handle":
    case "bar":
    case "knob":
    case "slider":
    case "button":
    case "trigger":
    case "crank":
      return slot("grip", 1);
    case "rein":
      return slot("lead", 2);
    case "pedal":
    case "stirrup":
      return slot("foot", 1);
    case "socket":
      return slot("socket", 1);
    case "hook":
      return slot("load", 1);
    case "surface":
    case "ledge":
    case "stack-top":
    case "aperture":
    case "circular-aperture":
    case "cavity":
    case "hinge":
    case undefined:
      return null;
  }
}
