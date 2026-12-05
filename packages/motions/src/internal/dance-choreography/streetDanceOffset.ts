/**
 * A member's offset from the beat for a uniform draw in [-1, 1], seconds. A
 * member lags by up to `vary` but anticipates only as far as the lead before
 * the first beat, because the action's clock starts at zero: a track locked
 * to the action's start leaves no room to be early.
 */
export function streetDanceOffset(vary: number, lead: number, draw: number): number {
  return draw < 0 ? draw * Math.min(vary, lead) : draw * vary;
}
