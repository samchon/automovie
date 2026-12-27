import type { IAutoMovieRigRange } from "@automovie/interface";

/**
 * An angle at the full turns that count for it: those that lie in its range, else the one
 * nearest to the range. Without a bound on both sides it is the one nearest to the value
 * before, inside the bound that there is.
 *
 * @returns Degrees with a key that is equal for equal turns, empty for the nearest one.
 */
export function listFullTurns(
  angle: number,
  { least, most }: IAutoMovieRigRange,
  before: number,
  remaining: number = 1,
): readonly { readonly angle: number; readonly key: string }[] {
  if (least === -Infinity || most === Infinity) {
    const near: number = angle + 360 * Math.round((before - angle) / 360);
    if (near < least)
      return [{ angle: near + 360 * Math.ceil((least - near) / 360), key: "" }];
    if (near > most)
      return [{ angle: near - 360 * Math.ceil((near - most) / 360), key: "" }];
    return [{ angle: near, key: "" }];
  }
  const first: number = Math.ceil((least - angle) / 360);
  const last: number = Math.floor((most - angle) / 360);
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
