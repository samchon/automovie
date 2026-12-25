import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";

/**
 * Read by how much a body stands below its stated pose, linear between the seconds
 * at which it was pressed and zero before the first and from `end` on.
 */
export function readImprintSink(
  steps: readonly (readonly [time: number, sink: number])[],
  end: number,
): (t: number) => number {
  const after: (t: number) => number = prepareFirstAfter(
    steps.length,
    (i: number): number => steps[i]![0],
  );
  return (t: number): number => {
    const next: number = after(t);
    if (next === 0 || t >= end) return 0;
    const [from, sink]: readonly [number, number] = steps[next - 1]!;
    const to: readonly [number, number] | undefined = steps[next];
    return to === undefined
      ? sink
      : sink + ((t - from) / (to[0] - from)) * (to[1] - sink);
  };
}
