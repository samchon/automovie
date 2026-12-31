import type { ITimed } from "../leg-solving/ITimed";

/**
 * Whether a stated rate moves a coordinate at a second, so that no pose finds it.
 *
 * Where the run begins it has moved nothing yet, so another way may lead there. Where it ends its
 * value is what it has run to, and what leads on begins at that.
 */
export function isRated(
  { rates, rated }: Pick<ITimed, "rates" | "rated">,
  body: number,
  coordinate: number,
  second: number,
): boolean {
  if (rated && rates.length > 1) return rated(rates, body, coordinate, second);
  return rates.some(
    ({ body: other, coordinate: moved, interval: { start, end } }) =>
      other === body && moved === coordinate && start < second && second <= end,
  );
}

export namespace isRated {
  /** Keep only the last immutable rate list for this schedule, including a restaged selection. */
  export function prepare(): (
    rates: ITimed["rates"],
    body: number,
    coordinate: number,
    second: number,
  ) => boolean {
    let source: ITimed["rates"] | undefined;
    const bodies = new Map<number, Map<number, ISpan[]>>();
    return (rates, body, coordinate, second) => {
      if (rates !== source) {
        bodies.clear();
        for (const { body, coordinate, interval } of rates) {
          let joints = bodies.get(body);
          if (!joints) bodies.set(body, (joints = new Map()));
          let spans = joints.get(coordinate);
          if (!spans) joints.set(coordinate, (spans = []));
          spans.push({ start: interval.start, end: interval.end });
        }
        source = rates;
      }
      const spans = bodies.get(body)?.get(coordinate);
      if (!spans?.length) return false;
      if (spans.length === 1) return spans[0]!.start < second && second <= spans[0]!.end;
      // A prefix maximum also covers an earlier run that outlasts a shorter, nested one.
      if (!spans[0]!.ordered) {
        spans.sort((a, b) => a.start - b.start);
        for (let i = 1; i < spans.length; ++i)
          spans[i]!.end = Math.max(spans[i - 1]!.end, spans[i]!.end);
        spans[0]!.ordered = true;
      }
      let lo = 0;
      let hi = spans.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (spans[mid]!.start < second) lo = mid + 1;
        else hi = mid;
      }
      return lo > 0 && second <= spans[lo - 1]!.end;
    };
  }
}

interface ISpan {
  readonly start: number;
  end: number;
  ordered?: boolean;
}
