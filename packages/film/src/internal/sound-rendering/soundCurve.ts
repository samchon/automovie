import type {
  AutoMovieSoundCurve,
  IAutoMovieSoundKey,
} from "@automovie/interface";

/** Prepare a curve of a sound graph, read at samples in rising order. */
export function soundCurve(
  curve: AutoMovieSoundCurve,
  sampleRate: number,
): (
  index: number,
) => number {
  if (typeof curve === "number") return (): number => curve;
  let next: number = 0;
  return (index: number): number => {
    const time: number = index / sampleRate;
    while (next < curve.length && curve[next]!.at <= time) ++next;
    const before: IAutoMovieSoundKey = curve[Math.max(0, next - 1)]!;
    const after: IAutoMovieSoundKey = curve[next] ?? before;
    const span: number = after.at - before.at;
    return span > 0
      ? before.value + (after.value - before.value) * (time - before.at) / span
      : before.value;
  };
}
