/**
 * Draw how far a wandering body is beside its way at each step.
 *
 * It bows out to one side and then to the other, each bow half a sine wave. The
 * bows differ in length evenly from half to one and a half of their mean, and in
 * height evenly up to the greatest. They end where the way ends, so the body
 * starts and arrives on it. A way shorter than one bow bows out in proportion.
 *
 * @param props.count The whole steps of the way.
 * @param props.across The greatest distance to either side.
 * @param props.strides The mean strides from one side to the other and back, which is as many steps to one bow.
 * @param props.draw The next value drawn evenly from [0, 1).
 * @returns The distance to the left after 0, 1, ..., `count` steps.
 */
export function layDrift(props: { count: number; across: number; strides: number; draw: () => number }): number[] {
  const { count, across, strides, draw } = props;
  const first: number = draw() < 0.5 ? 1 : -1;
  const greatest: number = across * Math.min(1, count / strides);
  const bows: readonly { length: number; height: number }[] = Array.from({ length: Math.max(1, Math.round(count / strides)) },
    (_: unknown, k: number) => ({ length: 0.5 + draw(), height: (k % 2 ? -first : first) * greatest * draw() }));
  const scale: number = count / bows.reduce((sum: number, bow): number => sum + bow.length, 0);
  const offsets: number[] = [];
  let k: number = 0, from: number = 0;
  for (let step: number = 0; step < count; ++step) {
    while (step >= from + scale * bows[k]!.length && k < bows.length - 1) from += scale * bows[k++]!.length;
    const { length, height } = bows[k]!;
    offsets.push(height * Math.sin(Math.PI * (step - from) / (scale * length)));
  }
  return [...offsets, 0];
}
