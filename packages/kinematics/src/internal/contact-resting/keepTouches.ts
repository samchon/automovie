import type { IFoundTouch } from "./IFoundTouch";

/**
 * Leave out the touches that a movement at other seconds has to show anew.
 *
 * Up to the first moment that has moved, everything is as it was. A touch behind it that hangs on no
 * moment can lie elsewhere now, and so can the second at which a pull parts two bodies.
 *
 * @param props.before The seconds of the moments at which the touches were found.
 * @param props.after The seconds of now. Those behind the first `count` ones belong to touches.
 * @param props.tolerance Seconds by which a moment may move.
 * @returns The same list when nothing goes.
 */
export function keepTouches(props: {
  readonly touches: readonly IFoundTouch[];
  readonly before: Float64Array;
  readonly after: Float64Array;
  readonly count: number;
  readonly tolerance: number;
}): readonly IFoundTouch[] {
  const { touches, before, after, count, tolerance } = props;
  if (before === after || touches.length === 0) return touches;
  let first: number = Infinity;
  for (let moment: number = 0; moment < count; ++moment) {
    const [old, now]: readonly [number, number] = [
      before[moment]!,
      after[moment]!,
    ];
    if (old !== now && Math.abs(old - now) > tolerance)
      first = Math.min(first, old, now);
  }
  if (first === Infinity) return touches;
  const kept: readonly IFoundTouch[] = touches.flatMap((touch) => {
    if (touch.moment === null && touch.second > first) return [];
    return touch.until !== null && touch.until > first
      ? [{ ...touch, until: null }]
      : [touch];
  });
  return kept.length === touches.length && kept.every((touch, index) => touch === touches[index])
    ? touches
    : kept;
}
