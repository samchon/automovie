import type { IReadingOrder } from "./IReadingOrder";
import { leastDistances } from "./leastDistances";

/** The seconds that one moment surely lies after another one, by the text alone. */
export function orderDistance(
  order: IReadingOrder,
  from: number,
  to: number,
): number {
  const { reading: { moments, durations }, distances } = order;
  const known = distances.get(from);
  if (known) {
    const { values, extra } = known;
    const at = (i: number): number => i < values.length ? values[i]! : extra[i - values.length]!;
    let next = known.durationCount;
    // A new share only reads earlier moments. A fixed offset has one
    // reverse edge as well. Check it after rounding before retaining the
    // earlier distances. A contradiction instead needs the new round cap.
    if (known.settled) {
      for (let i = values.length + extra.length; i < moments.length; ++i) {
        const { second, between } = moments[i]!;
        if (second !== null) break;
        if (between) {
          if (between.from >= i || between.to >= i) break;
          const value = (1 - between.share) * at(between.from) + between.share * at(between.to);
          extra.push(value > -Infinity ? value : -Infinity);
        } else {
          const edge = durations[next];
          if (!edge || edge.to !== i || edge.from >= i || edge.least !== edge.most ||
              !(Math.abs(edge.least) < Infinity)) break;
          const base = at(edge.from);
          const value = base + edge.least;
          if (value - edge.most > base) break;
          extra.push(value);
          ++next;
        }
      }
    }
    if (values.length + extra.length === moments.length && next === durations.length) {
      known.durationCount = next;
      return at(to);
    }
  }
  let prepared = order.prepared;
  if (
    prepared === undefined ||
    prepared.momentCount !== moments.length ||
    prepared.durationCount !== durations.length
  ) {
    prepared = {
      momentCount: moments.length,
      durationCount: durations.length,
      run: leastDistances.prepare(moments, durations),
    };
    order.prepared = prepared;
  }
  let settled = true;
  const found = prepared.run(from, () => { settled = false; });
  distances.set(from, { values: found, extra: [], settled, durationCount: durations.length });
  return found[to]!;
}
