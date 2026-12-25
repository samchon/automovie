import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IContactCurves } from "./IContactCurves";

/** Take what is known of the force of a contact over its phase. An axle of unknown strength bounds nothing. */
export function takeContactCurves(
  { load, slides, passes }: Pick<AutoMovieKinematicsMassMovement.IContact, "load" | "slides" | "passes">,
): IContactCurves {
  return {
    load: load ?? null,
    slid: slides ?? [],
    passed: passes && (passes.least || passes.most) ? passes : null,
  };
}
