import type { IAutoMovieRigRange } from "@automovie/interface";

/**
 * An angle at the full turns that count for it: those that lie in its range, else the one
 * nearest to the range. Without a bound on both sides it is the one nearest to the value
 * before, inside the bound that there is.
 *
 * @returns Degrees with a key that is equal for equal turns, empty for an unrestricted axis.
 */
export function listFullTurns(
  angle: number,
  { least, most }: IAutoMovieRigRange,
  before: number,
  remaining: number = 1,
): readonly { readonly angle: number; readonly key: string }[] {
  if (least === -Infinity || most === Infinity) {
    const near: number = angle + 360 * Math.round((before - angle) / 360);
    // With a single limit, translating a suffix by a full turn can put
    // it outside the range. Future steps must distinguish those copies.
    if (least === -Infinity && most === Infinity) return [{ angle: near, key: "" }];
    const value = near < least ? near + 360 * Math.ceil((least - near) / 360)
      : near > most ? near - 360 * Math.ceil((near - most) / 360) : near;
    return [{ angle: value, key: String(value) }];
  }
  const first: number = Math.ceil((least - angle) / 360);
  const last: number = Math.floor((most - angle) / 360);
  if (first === last) {
    // The old window starts at first and adds index zero, including at -0.
    const winding = first === 0 ? 0 : first;
    return [{ angle: angle + 360 * winding, key: String(winding) }];
  }
  if (first > last) {
    const above: number = angle + 360 * first;
    const below: number = angle + 360 * last;
    return [{ angle: above - most < least - below ? above : below, key: "" }];
  }
  // Translating a suffix by one whole turn keeps all its internal steps.
  // It can approach a range edge by at most one winding per remaining
  // sample without a jump. More distant copies cannot improve the path.
  const near = Math.max(
    first,
    Math.min(last, Math.round((before - angle) / 360)),
  );
  const from = Math.max(first, near - remaining);
  const to = Math.min(last, near + remaining);
  return Array.from({ length: to - from + 1 }, (_, index) => ({
    angle: angle + 360 * (from + index),
    key: `${from + index}`,
  }));
}
