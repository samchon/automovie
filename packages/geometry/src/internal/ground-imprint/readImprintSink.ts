import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import { mixGroundHeight } from "../surface-ground/mixGroundHeight";

/**
 * Read by how much a body stands below its stated pose, linear between the seconds
 * at which it was pressed and zero before the first and from `end` on.
 */
export function readImprintSink(
  steps: readonly (readonly [time: number, sink: number])[],
  end: number,
): (t: number) => number {
  if (steps.length === 0) return () => 0;
  if (steps.length === 1) {
    const [start, sink] = steps[0]!;
    return (t: number): number => t >= start && t < end ? sink : 0;
  }
  const after: (t: number) => number = prepareFirstAfter(
    steps.length,
    (i: number): number => steps[i]![0],
  );
  return (t: number): number => {
    if (t >= end || t < steps[0]![0]) return 0;
    const next: number = after(t);
    if (next === 0) return 0;
    const [from, sink]: readonly [number, number] = steps[next - 1]!;
    const to: readonly [number, number] | undefined = steps[next];
    if (to === undefined || t === from) return sink;
    const span: number = to[0] - from;
    const fraction: number = span === Infinity
      ? (t / 2 - from / 2) / (to[0] / 2 - from / 2)
      : (t - from) / span;
    return mixGroundHeight(sink, to[1], fraction);
  };
}
