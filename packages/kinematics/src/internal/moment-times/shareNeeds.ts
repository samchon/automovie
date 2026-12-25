import type { IShareNeed } from "./IShareNeed";
import type { IShareWay } from "./IShareWay";

/** Rounding steps of a double within which two sums of shares are one. */
const EQUAL_WEIGHTS: number = 8 * Number.EPSILON;

/**
 * What a way between moments at shares asks of the times between the moments around them.
 *
 * The time of the way is a sum of those times with fixed weights. When it is short, all
 * that lengthen it grow in one proportion, and all that shorten it grow no further. When
 * nothing lengthens it, all that shorten it shrink in one proportion. A single time bears
 * the whole need, and then the need is exact. Several might bear it in another division,
 * so then it is sufficient and may ask for more than there has to be.
 *
 * @param weights Weight of each moment in the time of the way. They add up to 0.
 * @param seconds Second of each moment that has a weight.
 * @param room Seconds by which a way may be short.
 * @param giving Seconds by which a time already gave way, which is not asked for again.
 */
export function shareNeeds(
  { from, least, duration }: IShareWay,
  weights: ReadonlyMap<number, number>,
  seconds: readonly (number | null)[],
  room: number,
  giving: number,
): readonly IShareNeed[] {
  const secondOf = (moment: number): number => seconds[moment] as number;
  const order: number[] = [...weights.keys()]
    .filter((moment: number): boolean => Math.abs(weights.get(moment) as number) > EQUAL_WEIGHTS)
    .sort((a: number, b: number): number => secondOf(a) === secondOf(b) ? a - b : secondOf(a) - secondOf(b));
  let rest: number = 0;
  const times: { from: number; to: number; seconds: number; weight: number }[] = [];
  for (let index: number = 0; index + 1 < order.length; ++index) {
    rest -= weights.get(order[index]) as number;
    if (Math.abs(rest) <= EQUAL_WEIGHTS) continue;
    const [begin, end]: readonly number[] = order.slice(index, index + 2);
    times.push({
      from: begin,
      to: end,
      seconds: secondOf(end) - secondOf(begin),
      weight: rest,
    });
  }
  const sum = (
    side: number,
    read: (time: (typeof times)[number]) => number,
  ): number =>
    times.reduce(
      (total: number, time): number =>
        time.weight * side > 0
          ? total + Math.abs(time.weight) * read(time)
          : total,
      0,
    );
  const longer: number = sum(1, ({ seconds: length }): number => length);
  const shorter: number = sum(-1, ({ seconds: length }): number => length);
  const all: number = sum(1, (): number => 1) + sum(-1, (): number => 1);
  if (least - longer + shorter <= room + giving * Math.max(1, all)) return [];

  const need = (
    begin: number,
    end: number,
    low: number,
    high: number,
  ): IShareNeed => ({
    row: {
      duration: -1,
      from: begin,
      to: end,
      least: low,
      most: high,
      own: true,
      layer: 0,
      wish: 0,
      target: 0,
      weight: 0,
    },
    duration,
    split: times.length > 1,
  });
  if (times.length === 0) return [need(from, from, least, Infinity)];
  const side: number = times.some(({ weight }): boolean => weight > 0) ? 1 : -1;
  // When every interval has negative weight and `least >= 0`, the positive-weight (`to`)
  // moments currently lie before the negative-weight (`from`) moments. Shift the crossing
  // intervals so `to` overtakes `from` instead of collapsing internal spans of `from` to `<= 0`.
  if (side < 0 && least >= 0) {
    const isCrossing = ({ from: begin, to: end }: (typeof times)[number]): boolean =>
      (weights.get(begin) ?? 0) > EQUAL_WEIGHTS &&
      (weights.get(end) ?? 0) < -EQUAL_WEIGHTS;
    const crossWeight: number = times.reduce(
      (total: number, time): number =>
        isCrossing(time) ? total + Math.abs(time.weight) : total,
      0,
    );
    if (crossWeight > EQUAL_WEIGHTS) {
      const shift: number = (least + shorter) / crossWeight;
      return times.map((time): IShareNeed =>
        need(
          time.from,
          time.to,
          -Infinity,
          isCrossing(time) ? time.seconds - shift : time.seconds,
        ),
      );
    }
  }
  const whole: number = side > 0 ? longer : shorter;
  const asked: number = side > 0 ? least + shorter : -least;
  const each: number = asked / sum(side, (): number => 1);
  return times.map(
    ({ from: begin, to: end, seconds: length, weight }): IShareNeed => {
      if (weight * side < 0) return need(begin, end, -Infinity, length);
      const share: number = whole > 0 ? (length * asked) / whole : each;
      return side > 0
        ? need(begin, end, share, Infinity)
        : need(begin, end, -Infinity, share);
    },
  );
}
