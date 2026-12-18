import { isEqualApprox } from "./isEqualApprox";

/**
 * Place a contact window's boundary on the film's clock, at the event it
 * coincides with.
 *
 * A boundary comes back from its share of the action's end and can miss by a
 * rounding the second it was stated at. Godot keeps two key times that
 * `Math::is_equal_approx` calls equal as one key, the one set later standing
 * (`Animation::_marker_insert`), so the event's second, set over the boundary,
 * is where the window opens or closes.
 *
 * @param time The boundary, in film seconds.
 * @param events The action's events, in film seconds.
 */
export function placeContactBoundary(
  time: number,
  events: readonly number[],
): number {
  for (const event of events) if (isEqualApprox(time, event)) return event;
  return time;
}
