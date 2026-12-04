import type { WheelPlantWindow } from "./WheelPlantWindow";

/** Prepare contact knots only within the bearing window, including its exact closing second. */
export function prepareGymnasticsWheelPlantWindow<Key>(
  first: number,
  last: number,
  step: number,
  solve: (t: number) => Key,
): <Pair>(preparePair: (a: Key, b: Key) => Pair) => WheelPlantWindow<Pair> {
  const keys: IPrepareWindowKey<Key>[] = [];
  const count: number = Math.ceil((last - first) / step);
  for (let i: number = 0; i < count; ++i) {
    const at: number = first + i * step;
    if (at >= last) break;
    keys.push({ at, value: solve(at) });
  }
  keys.push({ at: last, value: solve(last) });
  return <Pair>(preparePair: (a: Key, b: Key) => Pair): WheelPlantWindow<Pair> => {
    const exact: Pair[] = keys.map(({ value }) => preparePair(value, value));
    const closed: Pair = exact.at(-1)!;
    if (keys.length === 1) return () => [closed, 0];
    const opened: Pair = exact[0]!;
    const intervals = keys.slice(0, -1).map((a, i) => {
      const b = keys[i + 1]!;
      return {
        at: a.at,
        span: b.at - a.at,
        pair: preparePair(a.value, b.value),
      };
    });
    return (t: number): readonly [Pair, number] => {
      if (t <= first) return [opened, 0];
      if (t >= last) return [closed, 0];
      const previous: number = Math.min(
        keys.length - 2,
        Math.floor((t - first) / step),
      );
      const interval = intervals[previous]!;
      const u: number = Math.min(
        1,
        Math.max(0, (t - interval.at) / interval.span),
      );
      return u === 0
        ? [exact[previous]!, 0]
        : u === 1
          ? [exact[previous + 1]!, 0]
          : [interval.pair, u];
    };
  };
}

interface IPrepareWindowKey<Key> {
  at: number;
  value: Key;
}
